/**
 * Your stats across sessions (docs/poker-concept.md, Session, chips and stats).
 */
import type { Day } from '@tanpk-games/platform';
import type { Hand } from './hand.ts';
import { YOU } from './players.ts';
import type { Difficulty } from './session.ts';

export interface SessionRecord {
  readonly day: Day;
  readonly difficulty: Difficulty;
  readonly hands: number;
  readonly result: number;
}

export interface Stats {
  readonly played: number;
  /** Hands where you took all or part of a pot with someone else's chips in it. */
  readonly won: number;
  /** Hands where you put chips in and won nothing. */
  readonly lost: number;
  /** Chips won minus chips lost, over every hand. */
  readonly net: number;
  /** The most you collected in one hand you won. */
  readonly biggestPot: number;
  /** The latest sessions, newest first. */
  readonly history: readonly SessionRecord[];
}

export const HISTORY_LENGTH = 20;

export const emptyStats = (): Stats => ({
  played: 0,
  won: 0,
  lost: 0,
  net: 0,
  biggestPot: 0,
  history: [],
});

/** What one hand meant for you. */
export interface Outcome {
  /** Chips you put in. */
  readonly put: number;
  /** Chips you collected, your own uncalled chips included. */
  readonly collected: number;
  readonly won: boolean;
}

export function outcome(hand: Hand): Outcome {
  if (!hand.result) throw new Error('outcome: the hand is not over');
  return {
    put: hand.seats[YOU]!.total,
    collected: hand.result.won[YOU]!,
    // Your own uncalled chips coming back is not a win.
    won: hand.result.pots.some(
      (p) => p.winners.includes(YOU) && p.contributors.some((seat) => seat !== YOU),
    ),
  };
}

export function recordHand(stats: Stats, o: Outcome): Stats {
  return {
    ...stats,
    played: stats.played + 1,
    won: stats.won + (o.won ? 1 : 0),
    lost: stats.lost + (!o.won && o.put > 0 ? 1 : 0),
    net: stats.net + o.collected - o.put,
    biggestPot: o.won ? Math.max(stats.biggestPot, o.collected) : stats.biggestPot,
  };
}

export function recordSession(stats: Stats, record: SessionRecord): Stats {
  return { ...stats, history: [record, ...stats.history].slice(0, HISTORY_LENGTH) };
}

/** Hands won out of hands played, from 0 to 1. */
export const winRate = (stats: Stats): number => (stats.played ? stats.won / stats.played : 0);
