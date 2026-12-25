/**
 * The Silent Stones: three standing stones that speak in one order, over and over. Touched in
 * that order they stay lit; out of order they all go dark. Nothing is lost, and nothing is timed.
 */
import { STONES, type StoneId } from '../content/river.ts';

/** The order they speak in, from the map. */
export const ORDER = Object.keys(STONES) as readonly StoneId[];

export interface Stones {
  /** Those touched in turn so far. */
  readonly lit: readonly StoneId[];
}

export const DARK: Stones = { lit: [] };
export const LIT: Stones = { lit: ORDER };

export const solved = ({ lit }: Stones): boolean => lit.length === ORDER.length;

/** What a touch did: `right` was next, `wrong` wasn't, `reset` put them all out on purpose. */
export type Touch = 'right' | 'solved' | 'wrong' | 'reset' | 'nothing';

export function touch(stones: Stones, id: StoneId): { stones: Stones; did: Touch } {
  if (solved(stones)) return { stones, did: 'nothing' };
  if (stones.lit.includes(id)) return { stones: DARK, did: 'reset' };
  if (ORDER[stones.lit.length] !== id) return { stones: DARK, did: 'wrong' };
  const next = { lit: [...stones.lit, id] };
  return { stones: next, did: solved(next) ? 'solved' : 'right' };
}

/** How long each one's turn is when they speak, and the rest after the last. Seconds. */
export const TURN = 1.15;
export const REST = 3.6;
export const ROUND = ORDER.length * TURN + REST;

/** Who speaks at a time since the clue began, and how far into its turn it is, 0 to 1. */
export function speaking(seconds: number): { id: StoneId; part: number } | undefined {
  const at = ((seconds % ROUND) + ROUND) % ROUND;
  const id = ORDER[Math.floor(at / TURN)];
  return id && { id, part: (at % TURN) / TURN };
}

/** A pulse of light over one turn: it comes quickly and goes slowly. */
export const pulse = (part: number): number =>
  part <= 0 || part >= 1 ? 0 : Math.sin(Math.PI * part ** 0.55) ** 2;
