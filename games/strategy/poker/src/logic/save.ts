/**
 * What Poker saves (storageVersion 1), and the steps that change it. The game saves after every
 * step. The deck, its seed and every card stay out of it: during a hand only the public record
 * is saved, and a reload in the middle of a hand counts as a fold (docs/poker-concept.md,
 * Saving, and reloading in the middle of a hand).
 */
import { isDay, isRecord, type GameResult } from '@tanpk-games/platform';
import type { Hand } from './hand.ts';
import { SEAT_COUNT, YOU } from './players.ts';
import { share } from './pots.ts';
import {
  BUY_IN,
  DIFFICULTIES,
  afterHand,
  newSession,
  sessionResult,
  topUp,
  type Dealt,
  type Difficulty,
  type Session,
} from './session.ts';
import {
  HISTORY_LENGTH,
  emptyStats,
  outcome,
  recordHand,
  recordSession,
  type SessionRecord,
  type Stats,
} from './stats.ts';

export const SPEEDS = ['normal', 'fast'] as const;
export type Speed = (typeof SPEEDS)[number];

/** The public record of the hand in play: what everyone at the table could see. */
export interface InHand {
  /** The hand's number in the session. */
  readonly hand: number;
  readonly button: number;
  /** Chips each seat has put in. */
  readonly totals: readonly number[];
  readonly folded: readonly boolean[];
}

export interface SaveData {
  readonly session?: Session;
  readonly inHand?: InHand;
  readonly stats: Stats;
  readonly difficulty: Difficulty;
  readonly speed: Speed;
  /** How to play has been shown once, so it isn't shown on its own again. */
  readonly howToSeen: boolean;
}

export const emptySave = (): SaveData => ({
  stats: emptyStats(),
  difficulty: 'normal',
  speed: 'normal',
  howToSeen: false,
});

/** The save without one of its optional parts. */
function without(save: SaveData, key: 'session' | 'inHand'): SaveData {
  const out: { -readonly [K in keyof SaveData]: SaveData[K] } = { ...save };
  delete out[key];
  return out;
}
const dropHand = (save: SaveData): SaveData => without(save, 'inHand');

const publicRecord = (session: Session, hand: Hand): InHand => ({
  hand: session.hands,
  button: hand.button,
  totals: hand.seats.map((s) => s.total),
  folded: hand.seats.map((s) => s.status === 'folded'),
});

/** A hand is over: the session takes its stacks, and your stats count it. */
export function withHandOver(save: SaveData, hand: Hand): SaveData {
  if (!save.session) throw new Error('withHandOver: no session');
  return {
    ...dropHand(save),
    session: afterHand(save.session, hand),
    stats: recordHand(save.stats, outcome(hand)),
  };
}

/** A hand is dealt. Blinds can put two players all in, so it may already be over. */
export function withDealt(save: SaveData, dealt: Dealt): SaveData {
  const next = { ...save, session: dealt.session };
  if (dealt.hand.result) return withHandOver(next, dealt.hand);
  return { ...next, inHand: publicRecord(dealt.session, dealt.hand) };
}

/** After every action: the public record, or the end of the hand. */
export function withAction(save: SaveData, hand: Hand): SaveData {
  if (hand.result) return withHandOver(save, hand);
  if (!save.session) throw new Error('withAction: no session');
  return { ...save, inHand: publicRecord(save.session, hand) };
}

export interface Resumed {
  readonly save: SaveData;
  /** The chips you lost to a hand left in the middle, or null if there was none. */
  readonly forfeited: number | null;
}

/**
 * On load: a hand left in the middle counts as a fold. Your chips in it are lost, and shared by
 * the opponents still in the hand, odd chips in seat order from left of the button. Each
 * opponent gets their own chips back.
 */
export function resume(save: SaveData): Resumed {
  const { session, inHand } = save;
  if (!inHand) return { save, forfeited: null };
  if (!session) return { save: dropHand(save), forfeited: null };
  const lost = inHand.totals[YOU]!;
  const stillIn = inHand.folded.map((f, i) => (i !== YOU && !f ? i : -1)).filter((i) => i >= 0);
  const takers = stillIn.length ? stillIn : inHand.folded.map((_, i) => i).filter((i) => i !== YOU);
  const shares = share(lost, takers, inHand.button, SEAT_COUNT);
  const stacks = session.stacks.map((s, i) =>
    i === YOU ? s - lost : s + (shares[takers.indexOf(i)] ?? 0),
  );
  return {
    save: {
      ...dropHand(save),
      session: { ...session, stacks },
      stats: recordHand(save.stats, { put: lost, collected: 0, won: false }),
    },
    forfeited: lost,
  };
}

/** You leave the table: the session goes into the history, if any hand was played. */
export function withLeave(save: SaveData): SaveData {
  const { save: settled } = resume(save);
  const { session } = settled;
  if (!session) return settled;
  const rest = without(settled, 'session');
  if (session.hands === 0) return rest;
  const record: SessionRecord = {
    day: session.started,
    difficulty: settled.difficulty,
    hands: session.hands,
    result: sessionResult(session),
  };
  return { ...rest, stats: recordSession(settled.stats, record) };
}

/** A new session, leaving the current one first. */
export const withNewSession = (save: SaveData, day: string): SaveData => ({
  ...withLeave(save),
  session: newSession(day),
});

export function withTopUp(save: SaveData): SaveData {
  return save.session ? { ...save, session: topUp(save.session) } : save;
}

export const withDifficulty = (save: SaveData, difficulty: Difficulty): SaveData => ({
  ...save,
  difficulty,
});
export const withSpeed = (save: SaveData, speed: Speed): SaveData => ({ ...save, speed });
export const withHowToSeen = (save: SaveData): SaveData => ({ ...save, howToSeen: true });
/** Resets the stats and the history. The session goes on. */
export const withStatsReset = (save: SaveData): SaveData => ({ ...save, stats: emptyStats() });

// Reading saved data. It is untrusted: the player can edit it.

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isSeatList = <T>(v: unknown, test: (x: unknown) => x is T): v is T[] =>
  Array.isArray(v) && v.length === SEAT_COUNT && v.every(test);
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

function parseSession(v: unknown): Session | undefined {
  if (!isRecord(v)) return undefined;
  const { started, hands, button, stacks, bought } = v;
  if (!isDay(started) || !isCount(hands) || !isInt(button) || !isCount(bought)) return undefined;
  if (button < -1 || button >= SEAT_COUNT || (button === -1) !== (hands === 0)) return undefined;
  if (!isSeatList(stacks, isCount) || bought < BUY_IN) return undefined;
  return { started, hands, button, stacks, bought };
}

function parseInHand(v: unknown, session: Session): InHand | undefined {
  if (!isRecord(v)) return undefined;
  const { hand, button, totals, folded } = v;
  if (hand !== session.hands || button !== session.button || hand === 0) return undefined;
  if (!isSeatList(totals, isCount) || !isSeatList(folded, isBool)) return undefined;
  if (totals.some((t, i) => t > session.stacks[i]!)) return undefined;
  return { hand, button, totals, folded };
}

function parseRecord(v: unknown): SessionRecord | undefined {
  if (!isRecord(v)) return undefined;
  const { day, difficulty, hands, result } = v;
  if (!isDay(day) || !DIFFICULTIES.includes(difficulty as Difficulty)) return undefined;
  if (!isCount(hands) || !isInt(result)) return undefined;
  return { day, difficulty: difficulty as Difficulty, hands, result };
}

function parseStats(v: unknown): Stats {
  if (!isRecord(v)) return emptyStats();
  const count = (x: unknown) => (isCount(x) ? x : 0);
  const history = Array.isArray(v.history)
    ? v.history.map(parseRecord).filter((r): r is SessionRecord => r !== undefined)
    : [];
  const played = count(v.played);
  const won = Math.min(count(v.won), played);
  return {
    played,
    won,
    lost: Math.min(count(v.lost), played - won),
    net: isInt(v.net) ? v.net : 0,
    biggestPot: count(v.biggestPot),
    history: history.slice(0, HISTORY_LENGTH),
  };
}

/** Reads saved data, keeping what is valid. */
export function parseSave(value: unknown): SaveData {
  if (!isRecord(value)) return emptySave();
  const session = parseSession(value.session);
  const inHand = session ? parseInHand(value.inHand, session) : undefined;
  return {
    ...(session ? { session } : {}),
    ...(inHand ? { inHand } : {}),
    stats: parseStats(value.stats),
    difficulty: oneOf(DIFFICULTIES, value.difficulty, 'normal'),
    speed: oneOf(SPEEDS, value.speed, 'normal'),
    howToSeen: value.howToSeen === true,
  };
}

const chips = (n: number) => n.toLocaleString('en');
const signed = (n: number) => (n > 0 ? `+${chips(n)}` : n < 0 ? `−${chips(-n)}` : '0');
const hands = (n: number) => `${n} ${n === 1 ? 'hand' : 'hands'}`;

/**
 * What Your shelf shows: "Hand 14, 1,510 chips" during a session, then "+510 chips over 34 hands"
 * once you leave. Undefined if there's nothing to show.
 */
export function report(save: SaveData): GameResult | undefined {
  const { session } = save;
  if (session) {
    const stack = chips(session.stacks[YOU]!);
    const where = session.hands === 0 ? 'New session' : `Hand ${session.hands}`;
    return { completed: false, summary: `${where}, ${stack} chips` };
  }
  const last = save.stats.history[0];
  if (!last) return undefined;
  return { completed: true, summary: `${signed(last.result)} chips over ${hands(last.hands)}` };
}
