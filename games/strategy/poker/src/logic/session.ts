/**
 * A session at the table: everyone starts with 1,000 chips, and it lasts until you leave or start
 * a new one (docs/poker-concept.md, Session, chips and stats).
 */
import type { Day, Rng } from '@tanpk-games/platform';
import { newDeck } from './cards.ts';
import { newHand, stacksAfter, type Blinds, type Hand } from './hand.ts';
import { SEAT_COUNT, YOU } from './players.ts';

export const BUY_IN = 1000;
export const BLINDS: Blinds = { small: 10, big: 20 };

export const DIFFICULTIES = ['easy', 'normal', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface Session {
  readonly started: Day;
  /** Hands dealt so far. */
  readonly hands: number;
  /** The button's seat in the latest hand, or -1 before the first. */
  readonly button: number;
  /** Every seat's chips between hands, or at the start of the hand in play. */
  readonly stacks: readonly number[];
  /** The chips you have bought in for, the first 1,000 included. */
  readonly bought: number;
}

export const newSession = (started: Day): Session => ({
  started,
  hands: 0,
  button: -1,
  stacks: Array.from({ length: SEAT_COUNT }, () => BUY_IN),
  bought: BUY_IN,
});

export interface Dealt {
  /** The session at the start of the hand: the button moved, and opponents bought in again. */
  readonly session: Session;
  readonly hand: Hand;
  /** Opponents who ran out and bought in again for 1,000 before this hand. */
  readonly rebuys: readonly number[];
}

/**
 * Deals the next hand. An opponent with no chips buys in again first, so the table always has
 * five. The first button is drawn at random; after that it moves one seat clockwise.
 */
export function deal(session: Session, rng: Rng): Dealt {
  if (session.stacks[YOU]! <= 0) throw new RangeError('deal: you have no chips; top up first');
  const rebuys = session.stacks.map((s, i) => (i !== YOU && s <= 0 ? i : -1)).filter((i) => i >= 0);
  const stacks = session.stacks.map((s, i) => (rebuys.includes(i) ? BUY_IN : s));
  const button =
    session.button < 0 ? rng.int(0, SEAT_COUNT - 1) : (session.button + 1) % SEAT_COUNT;
  const hand = newHand({ stacks, button, blinds: BLINDS, deck: rng.shuffle(newDeck()) });
  return { session: { ...session, hands: session.hands + 1, button, stacks }, hand, rebuys };
}

/** The session once a hand is paid out. */
export function afterHand(session: Session, hand: Hand): Session {
  if (!hand.result) throw new Error('afterHand: the hand is not over');
  return { ...session, stacks: stacksAfter(hand) };
}

/** Between hands, with less than 1,000, you can top up to 1,000. Every chip bought counts. */
export const canTopUp = (session: Session): boolean => session.stacks[YOU]! < BUY_IN;

export function topUp(session: Session): Session {
  const stack = session.stacks[YOU]!;
  if (stack >= BUY_IN) return session;
  return {
    ...session,
    stacks: session.stacks.map((s, i) => (i === YOU ? BUY_IN : s)),
    bought: session.bought + BUY_IN - stack,
  };
}

/** Your result so far: your chips minus every chip you bought in for. */
export const sessionResult = (session: Session): number => session.stacks[YOU]! - session.bought;
