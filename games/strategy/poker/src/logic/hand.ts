/**
 * One hand of no-limit Texas Hold'em, as pure functions over immutable state (spec §13, §15).
 * Every action goes through `apply`, which checks it against `legalActions`; the UI and the
 * opponents never change a hand any other way. docs/poker-concept.md, The table.
 */
import type { Card } from './cards.ts';
import { compare, evaluate, type Evaluation } from './evaluate.ts';
import { pots, share, type Pot } from './pots.ts';

export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
export type SeatStatus = 'active' | 'folded' | 'all-in' | 'out';

export interface Seat {
  /** Chips behind. */
  readonly stack: number;
  /** Chips put in this street. */
  readonly street: number;
  /** Chips put in this hand. */
  readonly total: number;
  /** `out`: no chips at the start of the hand, so no cards. */
  readonly status: SeatStatus;
}

export type Action =
  | { readonly kind: 'fold' | 'check' | 'call' | 'all-in' }
  | { readonly kind: 'bet' | 'raise'; readonly to: number };

export type Move = 'small-blind' | 'big-blind' | 'fold' | 'check' | 'call' | 'bet' | 'raise';

/** An action as everyone at the table saw it. */
export interface PublicAction {
  readonly seat: number;
  readonly street: Street;
  readonly move: Move;
  /** Chips this action added. */
  readonly put: number;
  /** The seat's chips in this street afterwards. */
  readonly to: number;
  readonly allIn: boolean;
}

export interface Blinds {
  readonly small: number;
  readonly big: number;
}

export interface PotResult extends Pot {
  readonly winners: readonly number[];
  /** Each winner's chips, in the order of `winners`. */
  readonly shares: readonly number[];
}

export interface HandResult {
  /** False when everyone else folded: then no cards are shown. */
  readonly showdown: boolean;
  /** The main pot first, then the side pots. */
  readonly pots: readonly PotResult[];
  /** The chips each seat collects. */
  readonly won: readonly number[];
  /** Each seat's hand, for the seats that showed their cards. */
  readonly shown: readonly (Evaluation | null)[];
}

export interface Hand {
  readonly seats: readonly Seat[];
  readonly button: number;
  readonly smallBlind: number;
  readonly bigBlind: number;
  readonly blinds: Blinds;
  readonly street: Street;
  readonly board: readonly Card[];
  /** Each seat's two cards, or none for a seat that is out. Hidden: never observed or saved. */
  readonly holes: readonly (readonly Card[])[];
  /** The cards still to deal, top first. Hidden in the same way. */
  readonly deck: readonly Card[];
  /** The seat to act, or null when the hand is over. */
  readonly toAct: number | null;
  /** The street's highest bet. */
  readonly bet: number;
  /** The size of the last full bet or raise: the least a raise must add. */
  readonly minRaise: number;
  /**
   * The street's bet when each seat last acted, or null if it hasn't acted this street. A seat
   * may raise again only when facing at least a full raise since then (spec §15, rule 2).
   */
  readonly actedAt: readonly (number | null)[];
  readonly log: readonly PublicAction[];
  readonly result: HandResult | null;
}

export interface NewHand {
  readonly stacks: readonly number[];
  readonly button: number;
  readonly blinds: Blinds;
  /** The shuffled deck. Seats get two cards each in seat order, then the board comes off the top. */
  readonly deck: readonly Card[];
}

export interface Range {
  readonly min: number;
  readonly max: number;
}

/** What the seat to act may do. Amounts for bet, raise and all in are the street total after it. */
export interface Legal {
  readonly seat: number;
  readonly fold: boolean;
  readonly check: boolean;
  /** Chips a call adds: the amount to call, or the whole stack if that's less. */
  readonly call: number | null;
  readonly bet: Range | null;
  readonly raise: Range | null;
  readonly allIn: number | null;
}

export type HandErrorCode = 'hand-over' | 'not-your-turn' | 'illegal' | 'amount';
export interface HandError {
  readonly code: HandErrorCode;
  readonly message: string;
}
export type Applied =
  { readonly ok: true; readonly hand: Hand } | { readonly ok: false; readonly error: HandError };

const isCount = (n: number) => Number.isInteger(n) && n >= 0;
const inPlay = (s: Seat) => s.status !== 'out';
const live = (s: Seat) => s.status === 'active' || s.status === 'all-in';

/** The first seat after `from`, going clockwise, that passes `test`. */
function after(count: number, from: number, test: (seat: number) => boolean): number | null {
  for (let step = 1; step <= count; step++) {
    const seat = (from + step) % count;
    if (test(seat)) return seat;
  }
  return null;
}

function put(seat: Seat, chips: number): Seat {
  const stack = seat.stack - chips;
  return {
    stack,
    street: seat.street + chips,
    total: seat.total + chips,
    status: stack === 0 ? 'all-in' : seat.status,
  };
}

function needsToAct(h: Hand, i: number): boolean {
  const seat = h.seats[i]!;
  if (seat.status !== 'active') return false;
  if (seat.street < h.bet) return true;
  if (h.actedAt[i] !== null) return false;
  // A seat that has matched the bet acts only if someone else could still respond.
  return h.seats.some((other, j) => j !== i && other.status === 'active');
}

const othersActive = (h: Hand, i: number) =>
  h.seats.some((other, j) => j !== i && other.status === 'active');

/** Deals a hand: blinds posted, two cards each, the first seat to act chosen. */
export function newHand({ stacks, button, blinds, deck }: NewHand): Hand {
  const n = stacks.length;
  if (!stacks.every(isCount)) throw new RangeError('newHand: stacks must be whole chip counts');
  const playing = stacks.filter((s) => s > 0).length;
  if (playing < 2) throw new RangeError('newHand: at least two seats need chips');
  if (!Number.isInteger(button) || button < 0 || button >= n) {
    throw new RangeError(`newHand: no seat ${button}`);
  }
  if (!(blinds.small > 0 && blinds.big >= blinds.small)) {
    throw new RangeError('newHand: the big blind must be at least the small blind');
  }
  if (deck.length < 2 * playing + 5) throw new RangeError('newHand: not enough cards');

  let seats: Seat[] = stacks.map((stack) => ({
    stack,
    street: 0,
    total: 0,
    status: stack > 0 ? 'active' : 'out',
  }));
  const holdsChips = (i: number) => stacks[i]! > 0;
  // Two players: the button posts the small blind and acts first before the flop.
  const smallBlind = playing === 2 && holdsChips(button) ? button : after(n, button, holdsChips)!;
  const bigBlind = after(n, smallBlind, holdsChips)!;

  let next = 0;
  const holes = seats.map((s) => (inPlay(s) ? deck.slice(next, (next += 2)) : []));
  const log: PublicAction[] = [];
  for (const [seat, blind, move] of [
    [smallBlind, blinds.small, 'small-blind'],
    [bigBlind, blinds.big, 'big-blind'],
  ] as const) {
    const posted = put(seats[seat]!, Math.min(blind, seats[seat]!.stack));
    seats = seats.map((s, i) => (i === seat ? posted : s));
    log.push({
      seat,
      street: 'preflop',
      move,
      put: posted.total,
      to: posted.street,
      allIn: posted.status === 'all-in',
    });
  }

  const hand: Hand = {
    seats,
    button,
    smallBlind,
    bigBlind,
    blinds,
    street: 'preflop',
    board: [],
    holes,
    deck: deck.slice(next),
    toAct: null,
    bet: blinds.big,
    minRaise: blinds.big,
    actedAt: seats.map(() => null),
    log,
    result: null,
  };
  const first = after(n, bigBlind, (i) => needsToAct(hand, i));
  return first === null ? endStreet(hand) : { ...hand, toAct: first };
}

/** What the seat to act may do, or null when the hand is over. */
export function legalActions(h: Hand): Legal | null {
  const seat = h.toAct;
  if (seat === null || h.result) return null;
  const s = h.seats[seat]!;
  const toCall = h.bet - s.street;
  const allInTo = s.street + s.stack;
  const acted = h.actedAt[seat] ?? null;
  const reopened = acted === null || h.bet - acted >= h.minRaise;
  const canRaise = reopened && othersActive(h, seat);

  let bet: Range | null = null;
  let raise: Range | null = null;
  if (canRaise && h.bet === 0 && allInTo >= h.minRaise) {
    bet = { min: h.minRaise, max: allInTo };
  }
  if (canRaise && h.bet > 0 && allInTo >= h.bet + h.minRaise) {
    raise = { min: h.bet + h.minRaise, max: allInTo };
  }
  return {
    seat,
    fold: toCall > 0,
    check: toCall <= 0,
    call: toCall > 0 ? Math.min(toCall, s.stack) : null,
    bet,
    raise,
    allIn: s.stack > 0 && (canRaise || allInTo <= h.bet) ? allInTo : null,
  };
}

const fail = (code: HandErrorCode, message: string): Applied => ({
  ok: false,
  error: { code, message },
});

/** Applies one action for `seat`, after checking it is that seat's turn and the action is legal. */
export function apply(h: Hand, seat: number, action: Action): Applied {
  if (h.result) return fail('hand-over', 'The hand is over.');
  if (seat !== h.toAct)
    return fail('not-your-turn', `It is seat ${h.toAct}'s turn, not seat ${seat}'s.`);
  const legal = legalActions(h)!;
  const s = h.seats[seat]!;

  let chips: number;
  switch (action.kind) {
    case 'fold':
      if (!legal.fold) return fail('illegal', 'Nothing to call: check instead of folding.');
      chips = 0;
      break;
    case 'check':
      if (!legal.check) return fail('illegal', 'There is a bet to call.');
      chips = 0;
      break;
    case 'call':
      if (legal.call === null) return fail('illegal', 'There is nothing to call.');
      chips = legal.call;
      break;
    case 'bet':
    case 'raise': {
      const range = action.kind === 'bet' ? legal.bet : legal.raise;
      if (!range) return fail('illegal', `This seat can't ${action.kind} now.`);
      if (!Number.isInteger(action.to) || action.to < range.min || action.to > range.max) {
        return fail(
          'amount',
          `${action.kind} to ${action.to}: allowed ${range.min} to ${range.max}.`,
        );
      }
      chips = action.to - s.street;
      break;
    }
    case 'all-in':
      if (legal.allIn === null) return fail('illegal', "This seat can't go all in now.");
      chips = s.stack;
      break;
  }

  const updated = action.kind === 'fold' ? { ...s, status: 'folded' as const } : put(s, chips);
  let { bet, minRaise } = h;
  if (updated.street > bet) {
    if (updated.street - bet >= minRaise) minRaise = updated.street - bet;
    bet = updated.street;
  }
  const move: Move =
    action.kind === 'fold' || action.kind === 'check'
      ? action.kind
      : updated.street <= h.bet
        ? 'call'
        : h.bet === 0
          ? 'bet'
          : 'raise';
  const next: Hand = {
    ...h,
    seats: h.seats.map((x, i) => (i === seat ? updated : x)),
    bet,
    minRaise,
    actedAt: h.actedAt.map((a, i) => (i === seat ? bet : a)),
    log: [
      ...h.log,
      {
        seat,
        street: h.street,
        move,
        put: chips,
        to: updated.street,
        allIn: updated.status === 'all-in',
      },
    ],
  };
  return { ok: true, hand: progress(next, seat) };
}

function progress(h: Hand, last: number): Hand {
  if (h.seats.filter(live).length === 1) return finish(h);
  const next = after(h.seats.length, last, (i) => needsToAct(h, i));
  return next === null ? endStreet(h) : { ...h, toAct: next };
}

const DEAL: Partial<Record<Street, readonly [Street, number]>> = {
  preflop: ['flop', 3],
  flop: ['turn', 1],
  turn: ['river', 1],
};

/** Betting is over for this street: deal the next one, or go to the showdown after the river. */
function endStreet(h: Hand): Hand {
  const deal = DEAL[h.street];
  if (!deal) return finish(h);
  const [street, count] = deal;
  const next: Hand = {
    ...h,
    street,
    board: [...h.board, ...h.deck.slice(0, count)],
    deck: h.deck.slice(count),
    seats: h.seats.map((s) => ({ ...s, street: 0 })),
    bet: 0,
    minRaise: h.blinds.big,
    actedAt: h.seats.map(() => null),
    toAct: null,
  };
  const first = after(next.seats.length, next.button, (i) => needsToAct(next, i));
  return first === null ? endStreet(next) : { ...next, toAct: first };
}

/** Pays out every pot: to the one player left, or to the best hands at the showdown. */
function finish(h: Hand): Hand {
  const n = h.seats.length;
  const remaining = h.seats.map((s, i) => (live(s) ? i : -1)).filter((i) => i >= 0);
  const showdown = remaining.length >= 2;
  const shown: (Evaluation | null)[] = h.seats.map((_, i) =>
    showdown && remaining.includes(i) ? evaluate([...h.holes[i]!, ...h.board]) : null,
  );
  const won = h.seats.map(() => 0);
  const paid = pots(
    h.seats.map((s) => s.total),
    h.seats.map((s) => !live(s)),
  ).map((pot): PotResult => {
    let winners = [...pot.eligible];
    if (winners.length > 1) {
      const best = winners.reduce((a, b) => (compare(shown[b]!, shown[a]!) > 0 ? b : a));
      winners = winners.filter((i) => compare(shown[i]!, shown[best]!) === 0);
    }
    const shares = share(pot.amount, winners, h.button, n);
    winners.forEach((seat, k) => (won[seat] = won[seat]! + shares[k]!));
    return { ...pot, winners, shares };
  });
  return {
    ...h,
    street: showdown ? 'showdown' : h.street,
    toAct: null,
    result: { showdown, pots: paid, won, shown },
  };
}

/** Every seat's chips once the hand is paid out (or now, if it isn't over). */
export const stacksAfter = (h: Hand): number[] =>
  h.seats.map((s, i) => s.stack + (h.result?.won[i] ?? 0));

/** All the chips in the middle: every bet of this hand so far. */
export const potSize = (h: Hand): number => h.seats.reduce((sum, s) => sum + s.total, 0);

/**
 * Pot odds for a call: how often the call must win to pay for itself (spec §16.3).
 * `pot` is everything in the middle before the call.
 */
export const potOdds = (toCall: number, pot: number): number =>
  toCall <= 0 ? 0 : toCall / (pot + toCall);
