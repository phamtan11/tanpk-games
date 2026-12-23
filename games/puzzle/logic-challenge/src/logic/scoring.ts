/**
 * Scoring (docs/logic-challenge-concept.md, "Scoring"). The "How to play" screen shows
 * SCORING_RULES, and test/scoring.test.ts checks every example in it against `points()`.
 */
export type Result = 'right' | 'hint' | 'wrong';
export const RESULTS: readonly Result[] = ['right', 'hint', 'wrong'];

export const POINTS_PER_LEVEL = 100;
export const HINT_POINTS_PER_LEVEL = 50;

/** 100 × the grid's level when right, half that after a hint, 0 when wrong. */
export function points(level: number, result: Result): number {
  if (result === 'right') return POINTS_PER_LEVEL * level;
  if (result === 'hint') return HINT_POINTS_PER_LEVEL * level;
  return 0;
}

export interface RuleExample {
  case: string;
  level: number;
  result: Result;
  /** The sum as shown, ending in the points. */
  sum: string;
}

/** The scoring section of "How to play", as shown in the game. */
export const SCORING_RULES = {
  lines: [
    `A right piece scores ${POINTS_PER_LEVEL} × the grid's level.`,
    `After a hint, it scores ${HINT_POINTS_PER_LEVEL} × the level. A hint shows one rule and crosses off two pieces.`,
    'A wrong piece scores 0, and nothing is taken away. The next grid is a level easier.',
    'There is no timer: take the time to check every row.',
  ],
  examples: [
    { case: 'Right at level 1', level: 1, result: 'right', sum: '100 × 1 = 100' },
    { case: 'Right after a hint at level 4', level: 4, result: 'hint', sum: '50 × 4 = 200' },
    { case: 'Right at level 7', level: 7, result: 'right', sum: '100 × 7 = 700' },
  ] satisfies RuleExample[],
};
