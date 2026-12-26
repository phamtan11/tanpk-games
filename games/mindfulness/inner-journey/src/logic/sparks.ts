/**
 * The sparks that go up from what others left behind (docs/inner-journey/game-design.md,
 * "Memory Fragments"), one after another, for as long as it lies there.
 */

/** How many there are over a fragment at once, and how high over the ground they go, in metres. */
export const SPARKS = 7;
export const ABOVE = 2.7;
/** How much of its way one goes in a second. */
const PACE = 0.11;

/**
 * How far on its way a spark is, from 0 up to 1. `own` is any number that sets a fragment apart
 * from the others, below zero too. Without a time, for less motion, they hang there evenly.
 */
export function ageOf(spark: number, own: number, time?: number): number {
  if (time === undefined) return (spark + 0.5) / SPARKS;
  const gone = time * PACE + spark / SPARKS + own;
  return gone - Math.floor(gone);
}
