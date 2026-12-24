/**
 * How an opponent decides (docs/poker-concept.md, Opponents). It sees only an observation, judges
 * its hand as its difficulty allows, and lets its personality pick the action and the size. Every
 * decision comes with a reason, shown after the hand.
 */
import type { Rng } from '@tanpk-games/platform';
import { potOdds, type Action, type Hand, type Legal } from '../hand.ts';
import type { Style } from '../players.ts';
import type { Difficulty } from '../session.ts';
import { observe, type Observation } from './observe.ts';
import { LEVELS, PERSONALITIES, type Level, type Personality } from './personality.ts';
import { readOf, type Reads } from './reads.ts';
import { againstOne, madeStrength, outs, simulate, startingStrength } from './strength.ts';

export type Reason =
  | 'value'
  | 'pressure'
  | 'steal'
  | 'bluff'
  | 'semi-bluff'
  | 'trap'
  | 'playable'
  | 'pot-odds'
  | 'committed'
  | 'pot-control'
  | 'free'
  | 'weak'
  | 'too-expensive'
  | 'hunch';

export interface Profile {
  readonly style: Style;
  readonly difficulty: Difficulty;
}

export interface Decision {
  readonly action: Action;
  readonly reason: Reason;
  readonly street: Observation['street'];
  /**
   * How strong it judged its hand: before the flop the share of starting hands it beats, after it
   * the chance to beat one other hand.
   */
  readonly strength: number;
  /** Deals it simulated: 0 before the flop and at Easy. */
  readonly deals: number;
}

export interface DecideOptions {
  /** Hard only: the session's reads on each seat. */
  readonly reads?: Reads;
  /** The clock that stops a simulation at its time budget. Tests pass a fixed one. */
  readonly clock?: () => number;
}

type Intent =
  | { readonly kind: 'fold' | 'check' | 'call' | 'all-in'; readonly reason: Reason }
  | { readonly kind: 'raise'; readonly to: number; readonly reason: Reason };

const FOLD = { kind: 'fold' } as const;
const CHECK = { kind: 'check' } as const;
const CALL = { kind: 'call' } as const;
const ALL_IN = { kind: 'all-in' } as const;

const fold = (reason: Reason): Intent => ({ kind: 'fold', reason });
const check = (reason: Reason): Intent => ({ kind: 'check', reason });
const call = (reason: Reason): Intent => ({ kind: 'call', reason });
const raise = (to: number, reason: Reason): Intent => ({ kind: 'raise', to, reason });

/** Amounts are rounded to 5 chips, as a player would say them. */
const round = (chips: number) => Math.round(chips / 5) * 5;

/** The action closest to the intent among the legal ones. */
function toAction(obs: Observation, intent: Intent): Action {
  const { legal } = obs;
  switch (intent.kind) {
    case 'fold':
      return legal.fold ? FOLD : CHECK;
    case 'check':
      return legal.check ? CHECK : FOLD;
    case 'call':
      return legal.call !== null ? CALL : CHECK;
    case 'all-in':
      return legal.allIn !== null ? ALL_IN : legal.call !== null ? CALL : CHECK;
    case 'raise': {
      const range = legal.bet ?? legal.raise;
      if (range) {
        const to = Math.min(range.max, Math.max(range.min, round(intent.to)));
        if (to >= range.max) return ALL_IN;
        return { kind: legal.bet ? 'bet' : 'raise', to };
      }
      // No full raise is possible: all in if that's still more than a call.
      if (legal.allIn !== null && legal.allIn > obs.bet) return ALL_IN;
      return legal.call !== null ? CALL : CHECK;
    }
  }
}

/** All in instead, when the raise would leave too little behind to play for. */
function sized(obs: Observation, level: Level, to: number, reason: Reason): Intent {
  const reach = obs.stack + obs.inStreet;
  const putIn = to - obs.inStreet;
  if (level.effectiveStack) {
    // Never more than anyone could call: all in only when that's its own stack.
    const cap = obs.effectiveStack;
    if (cap - to < 0.5 * (obs.pot + putIn)) {
      return cap >= reach ? { kind: 'all-in', reason } : raise(cap, reason);
    }
  } else if (to >= 0.6 * reach) return { kind: 'all-in', reason };
  return raise(to, reason);
}

function preflop(obs: Observation, p: Personality, level: Level, rng: Rng): Intent {
  const s = startingStrength(obs.hole);
  const pos = level.position ? obs.position : 0.5;
  const big = obs.bigBlind;
  const before = obs.log.filter((a) => a.street === 'preflop');
  const raises = before.filter((a) => a.move === 'raise' || a.move === 'bet').length;
  const limpers = raises === 0 ? before.filter((a) => a.move === 'call').length : 0;
  const odds = potOdds(obs.toCall, obs.pot);
  const reach = obs.stack + obs.inStreet;
  const risky = obs.toCall > 0.25 * reach;

  // Late position plays more hands; a little noise keeps the same hand from always doing the same.
  const x = s + (pos - 0.5) * 0.12 + (rng.next() - 0.5) * 0.06;
  let playAt = p.tightness;
  if (raises > 0) playAt += (1 - playAt) * p.callingThreshold * 0.6 * Math.min(raises, 2);
  if (level.potOdds && obs.toCall > 0) playAt -= Math.max(0, 0.3 - odds) * 0.3;
  if (risky) playAt = Math.max(playAt, 0.93 - 0.2 * p.riskTolerance);

  const open = () => {
    const mult = level.disguise ? 2.2 + rng.next() : 2.5 + 0.5 * p.aggression;
    return big * mult + limpers * big;
  };
  const reraise = () => obs.bet * (level.disguise ? 2.6 + 0.8 * rng.next() : 3);
  const raiseTo = () => (raises === 0 ? open() : reraise());

  if (x < playAt) {
    if (level.bluffs && raises === 0 && limpers === 0 && pos >= 0.6) {
      if (rng.next() < p.bluffFrequency) return sized(obs, level, open(), 'steal');
    }
    if (obs.toCall === 0) return check('free');
    return fold(risky ? 'too-expensive' : 'weak');
  }
  const short = reach <= 12 * big;
  const place = (x - playAt) / (1 - playAt);
  const share = p.raiseFrequency * 0.5 ** raises;
  if (place >= 1 - share || (raises > 0 && s > 0.985)) {
    const reason = s >= 0.85 ? 'value' : 'pressure';
    if (short || (raises >= 2 && s > 0.985)) return { kind: 'all-in', reason };
    return sized(obs, level, raiseTo(), reason);
  }
  if (obs.toCall === 0) return check('free');
  return call(level.potOdds && odds < 0.2 ? 'pot-odds' : 'playable');
}

interface Judged {
  /** The chance to beat one other hand. */
  readonly one: number;
  /** The share of the pot it expects against everyone still in. */
  readonly equity: number;
  readonly deals: number;
}

function judge(obs: Observation, level: Level, rng: Rng, clock?: () => number): Judged {
  const k = Math.max(1, obs.opponents);
  if (level.deals === 0) {
    const one = madeStrength(obs.hole, obs.board);
    return { one, equity: one ** k, deals: 0 };
  }
  const sim = simulate(
    obs.hole,
    obs.board,
    k,
    level.deals,
    rng,
    clock,
    level.ranges ? floors(obs) : [],
  );
  return { one: againstOne(sim.equity, k), equity: sim.equity, deals: sim.deals };
}

/** The least starting strength of each player still in, from their play before the flop. */
const RAISED = 0.7;
const CALLED = 0.4;
function floors(obs: Observation): number[] {
  return obs.seats.flatMap((seat, i) => {
    if (i === obs.seat || !(seat.status === 'active' || seat.status === 'all-in')) return [];
    const moves = obs.log.filter((a) => a.seat === i && a.street === 'preflop').map((a) => a.move);
    if (moves.includes('raise') || moves.includes('bet')) return [RAISED];
    return [moves.includes('call') ? CALLED : 0];
  });
}

/** The last player to bet or raise this street. */
function bettor(obs: Observation): number | null {
  for (let i = obs.log.length - 1; i >= 0; i--) {
    const a = obs.log[i]!;
    if (a.street !== obs.street) break;
    if (a.move === 'bet' || a.move === 'raise') return a.seat;
  }
  return null;
}

function postflop(
  obs: Observation,
  p: Personality,
  level: Level,
  rng: Rng,
  judged: Judged,
  reads: Reads | undefined,
): Intent {
  const { one, equity } = judged;
  const k = Math.max(1, obs.opponents);
  const pos = level.position ? obs.position : 0.5;
  // Semi-bluffs need a real draw, a flush or an open-ended straight, against one or two players.
  const drawing = level.semiBluffs && k <= 2 && outs(obs.hole, obs.board) >= 8;
  const valueAt = 0.72 - 0.15 * p.aggression;

  const fraction = () => {
    // Normal bets more with a stronger hand, which a watchful player can notice. Hard doesn't.
    const f = level.disguise
      ? [0.5, 0.66, 0.75, 1][rng.int(0, 3)]!
      : level.potOdds
        ? 0.35 + 0.45 * one
        : 0.5;
    return f * (0.85 + 0.3 * p.aggression);
  };
  const betTo = (reason: Reason) =>
    sized(obs, level, obs.bet + Math.max(obs.bigBlind, fraction() * obs.pot), reason);
  const raiseTo = (reason: Reason) =>
    sized(obs, level, obs.bet + Math.max(obs.bet, fraction() * (obs.pot + obs.toCall)), reason);

  if (obs.toCall === 0) {
    if (one >= valueAt) {
      if (level.disguise && one >= 0.9 && k === 1 && obs.street === 'flop' && rng.next() < 0.2) {
        return check('trap');
      }
      if (rng.next() < 0.45 + 0.55 * p.aggression) return betTo('value');
      return check('pot-control');
    }
    if (drawing && rng.next() < p.bluffFrequency * 2) return betTo('semi-bluff');
    if (level.bluffs && one < 0.5 && k <= 2 && rng.next() < p.bluffFrequency * (0.6 + 0.8 * pos)) {
      return betTo('bluff');
    }
    if (one >= 0.5 && rng.next() < p.aggression * 0.3) return betTo('pressure');
    return check(one >= 0.5 ? 'pot-control' : 'weak');
  }

  const odds = potOdds(obs.toCall, obs.pot);
  // Hard calls a player who bets a lot with less, and a careful one with more.
  const from = bettor(obs);
  let trust = 1;
  if (level.reads && reads && from !== null) {
    const read = readOf(reads, from);
    trust = 1 - (read.aggression - 0.4) * 0.25 * read.weight;
  }
  let need = level.potOdds ? odds * (1.2 - 0.45 * p.riskTolerance) * trust : 0;
  if (obs.toCall > obs.stack * (0.2 + 0.6 * p.riskTolerance) && one < 0.8) need *= 1.3;
  const floor = (level.potOdds ? p.callingThreshold - 0.15 : p.callingThreshold + 0.1) * trust;

  if (one >= 0.85 - 0.15 * p.aggression && rng.next() < p.raiseFrequency) return raiseTo('value');
  if (drawing && k === 1 && rng.next() < p.bluffFrequency * 0.5) return raiseTo('semi-bluff');
  if (level.bluffs && k === 1 && one < 0.35 && rng.next() < p.bluffFrequency * 0.3) {
    return raiseTo('bluff');
  }
  if (one >= floor && equity >= need) {
    if (one >= valueAt) {
      return call(level.disguise && one >= 0.9 && obs.street !== 'river' ? 'trap' : 'value');
    }
    return call(level.potOdds ? 'pot-odds' : 'playable');
  }
  const committed = obs.committed > obs.stack;
  if (committed && equity >= odds * 0.8) return call('committed');
  return fold(one >= floor ? 'too-expensive' : 'weak');
}

/** Easy's random decisions, which lean towards calling. */
function hunch(obs: Observation, rng: Rng): Intent {
  const r = rng.next();
  if (r < 0.55) return obs.toCall > 0 ? call('hunch') : check('hunch');
  if (r < 0.75) return obs.toCall > 0 ? fold('hunch') : check('hunch');
  return raise(0, 'hunch');
}

/** Decides from the observation alone. The action is legal, and comes with its reason. */
export function decide(
  obs: Observation,
  profile: Profile,
  rng: Rng,
  options: DecideOptions = {},
): Decision {
  const p = PERSONALITIES[profile.style];
  const level = LEVELS[profile.difficulty];
  const base = { street: obs.street };
  // A random decision never risks more than half its chips.
  if (level.random > 0 && obs.toCall <= obs.stack / 2 && rng.next() < level.random) {
    const strength =
      obs.street === 'preflop' ? startingStrength(obs.hole) : madeStrength(obs.hole, obs.board);
    const intent = hunch(obs, rng);
    return { ...base, action: toAction(obs, intent), reason: intent.reason, strength, deals: 0 };
  }
  if (obs.street === 'preflop') {
    const intent = preflop(obs, p, level, rng);
    return {
      ...base,
      action: toAction(obs, intent),
      reason: intent.reason,
      strength: startingStrength(obs.hole),
      deals: 0,
    };
  }
  const judged = judge(obs, level, rng, options.clock);
  const intent = postflop(obs, p, level, rng, judged, options.reads);
  return {
    ...base,
    action: toAction(obs, intent),
    reason: intent.reason,
    strength: judged.one,
    deals: judged.deals,
  };
}

/** Whether the engine would accept the action. */
export function isLegal(legal: Legal, action: Action): boolean {
  switch (action.kind) {
    case 'fold':
      return legal.fold;
    case 'check':
      return legal.check;
    case 'call':
      return legal.call !== null;
    case 'all-in':
      return legal.allIn !== null;
    case 'bet':
    case 'raise': {
      const range = action.kind === 'bet' ? legal.bet : legal.raise;
      return (
        !!range && Number.isInteger(action.to) && action.to >= range.min && action.to <= range.max
      );
    }
  }
}

/**
 * The safety net before the engine: an action that isn't legal becomes the nearest legal one
 * (a bet clamped to its range, a call for less, or a check), and says it was adjusted. The tests
 * fail if that ever happens.
 */
export function legalise(legal: Legal, action: Action): { action: Action; adjusted: boolean } {
  if (isLegal(legal, action)) return { action, adjusted: false };
  const range =
    action.kind === 'bet' || action.kind === 'raise' ? (legal.bet ?? legal.raise) : null;
  let nearest: Action;
  if (range && 'to' in action) {
    const to = Math.min(range.max, Math.max(range.min, Math.round(action.to)));
    nearest = { kind: legal.bet ? 'bet' : 'raise', to };
  } else if (action.kind === 'check') nearest = legal.fold ? FOLD : CALL;
  else nearest = legal.check ? CHECK : legal.call !== null ? CALL : FOLD;
  return { action: nearest, adjusted: true };
}

export interface Acted extends Decision {
  readonly seat: number;
  readonly adjusted: boolean;
}

/** The seat to act decides, from what it can see, and the action is checked before it's used. */
export function act(hand: Hand, profile: Profile, rng: Rng, options: DecideOptions = {}): Acted {
  const obs = observe(hand);
  const decision = decide(obs, profile, rng, options);
  const { action, adjusted } = legalise(obs.legal, decision.action);
  return { ...decision, action, seat: obs.seat, adjusted };
}
