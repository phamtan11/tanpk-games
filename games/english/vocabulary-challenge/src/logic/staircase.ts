/**
 * The in-round staircase (docs/first-games-concept.md, "Difficulty"): after two right answers
 * in a row the wrong options get more plausible; one wrong answer steps back.
 *
 * - Level 0: other words from the pack, of another part of speech.
 * - Level 1: one of the word's own confusables among them.
 * - Level 2: all three confusables (similar spelling or meaning, checked by a reviewer).
 */
export type StairLevel = 0 | 1 | 2;

export interface Staircase {
  level: StairLevel;
  /** Right answers in a row at this level. */
  run: number;
}

export const STEP_UP_AFTER = 2;
export const START: Staircase = { level: 0, run: 0 };

export function step(stair: Staircase, correct: boolean): Staircase {
  if (!correct) return { level: Math.max(0, stair.level - 1) as StairLevel, run: 0 };
  const run = stair.run + 1;
  if (run >= STEP_UP_AFTER && stair.level < 2) {
    return { level: (stair.level + 1) as StairLevel, run: 0 };
  }
  return { level: stair.level, run };
}
