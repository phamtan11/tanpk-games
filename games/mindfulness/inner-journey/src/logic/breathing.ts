/** River Breathing: four seconds in, six out, and never a breath held. */

export const IN = 4;
export const OUT = 6;
const BREATH = IN + OUT;

/** A whole number of breaths, so it always ends at the end of one. */
export const secondsOf = (minutes: number): number => Math.round((60 * minutes) / BREATH) * BREATH;

export interface Breath {
  readonly way: 'in' | 'out';
  /** How much of this half has gone by, 0 to 1. */
  readonly part: number;
  /** How full the light is, 0 to 1. It turns softly at both ends. */
  readonly full: number;
}

export function breathAt(seconds: number): Breath {
  const at = seconds % BREATH;
  const way = at < IN ? 'in' : 'out';
  const part = way === 'in' ? at / IN : (at - IN) / OUT;
  const turn = (1 - Math.cos(Math.PI * part)) / 2;
  return { way, part, full: way === 'in' ? turn : 1 - turn };
}
