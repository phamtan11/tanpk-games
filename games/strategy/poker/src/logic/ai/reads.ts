/**
 * Hard opponents' reads: how aggressive each player has been this session, counted from public
 * actions only (docs/poker-concept.md, Difficulty). Nothing here ever sees a card.
 */
import type { PublicAction } from '../hand.ts';

export interface Reads {
  /** Per seat: bets and raises. */
  readonly aggressive: readonly number[];
  /** Per seat: calls. */
  readonly passive: readonly number[];
}

export const emptyReads = (seats: number): Reads => ({
  aggressive: Array.from({ length: seats }, () => 0),
  passive: Array.from({ length: seats }, () => 0),
});

/** Adds one hand's public actions. Blinds, checks and folds say nothing about aggression. */
export function readHand(reads: Reads, log: readonly PublicAction[]): Reads {
  const aggressive = [...reads.aggressive];
  const passive = [...reads.passive];
  for (const action of log) {
    if (action.move === 'bet' || action.move === 'raise') aggressive[action.seat]! += 1;
    else if (action.move === 'call') passive[action.seat]! += 1;
  }
  return { aggressive, passive };
}

export interface Read {
  /** The share of its bets, raises and calls that were bets and raises. */
  readonly aggression: number;
  /** How much to trust it, from 0 (nothing seen) towards 1. */
  readonly weight: number;
}

/** What the session says about one seat, starting from a typical player's 40%. */
export function readOf(reads: Reads, seat: number): Read {
  const a = reads.aggressive[seat] ?? 0;
  const p = reads.passive[seat] ?? 0;
  return { aggression: (a + 2) / (a + p + 5), weight: (a + p) / (a + p + 20) };
}
