/**
 * Scoring (docs/first-games-concept.md, "Scoring"). The "How to play" screen shows
 * SCORING_RULES, and test/scoring.test.ts checks that every example in it is what
 * `points()` gives.
 */
export type Mode = 'relaxed' | 'sprint';

export const POINTS_RIGHT = 100;
export const SPEED_BONUS_MAX = 50;
export const SPRINT_SECONDS = 12;
export const HINT_COST = 20;

/** ×1.5 from 4 right in a row, ×2 from 8. */
export function multiplier(streak: number): number {
  if (streak >= 8) return 2;
  if (streak >= 4) return 1.5;
  return 1;
}

/** Up to 50 points in Sprint, in proportion to the time left. */
export function speedBonus(msLeft: number): number {
  const left = Math.min(Math.max(msLeft, 0), SPRINT_SECONDS * 1000);
  return Math.round((SPEED_BONUS_MAX * left) / (SPRINT_SECONDS * 1000));
}

export interface Scored {
  correct: boolean;
  mode: Mode;
  /** Sprint only: the time left on the word's timer. */
  msLeft: number;
  usedHint: boolean;
  /** Right answers in a row, including this one. */
  streak: number;
}

/** (100 + speed bonus − hint) × streak multiplier, rounded. A wrong answer scores 0. */
export function points({ correct, mode, msLeft, usedHint, streak }: Scored): number {
  if (!correct) return 0;
  const bonus = mode === 'sprint' ? speedBonus(msLeft) : 0;
  const base = POINTS_RIGHT + bonus - (usedHint ? HINT_COST : 0);
  return Math.round(base * multiplier(streak));
}

/** Stars for a round: one at 60% right first time, two at 80%, three at 95%. */
export function stars(correct: number, total: number): 0 | 1 | 2 | 3 {
  if (total === 0) return 0;
  const share = correct / total;
  if (share >= 0.95) return 3;
  if (share >= 0.8) return 2;
  if (share >= 0.6) return 1;
  return 0;
}

export interface RuleExample {
  /** What happened, in words. */
  case: string;
  scored: Scored;
  /** The sum as shown, ending in the points. */
  sum: string;
}

/** The scoring section of "How to play", as shown in the game. */
export const SCORING_RULES = {
  lines: [
    `A right answer scores ${POINTS_RIGHT}.`,
    `In Sprint you have ${SPRINT_SECONDS} seconds a word, and a fast answer adds up to ${SPEED_BONUS_MAX}.`,
    `Peeking at the Vietnamese meaning first costs ${HINT_COST}.`,
    'A streak multiplies the points: ×1.5 from 4 right in a row, ×2 from 8.',
    'A wrong answer scores 0, and the word comes back later in the round for practice. Practice answers don’t score or count for your streak.',
    'Stars: one for 6 of 10 right first time, two for 8, three for 10.',
  ],
  examples: [
    {
      case: 'Right, in Relaxed',
      scored: { correct: true, mode: 'relaxed', msLeft: 0, usedHint: false, streak: 1 },
      sum: '100',
    },
    {
      case: 'Right in Sprint, 6 seconds left, 4 in a row',
      scored: { correct: true, mode: 'sprint', msLeft: 6000, usedHint: false, streak: 4 },
      sum: '(100 + 25) × 1.5 = 188',
    },
    {
      case: 'Right after peeking, 8 in a row',
      scored: { correct: true, mode: 'relaxed', msLeft: 0, usedHint: true, streak: 8 },
      sum: '(100 − 20) × 2 = 160',
    },
  ] satisfies RuleExample[],
};
