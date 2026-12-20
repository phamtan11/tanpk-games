/**
 * Leitner scheduling (docs/first-games-concept.md, "Spaced repetition").
 *
 * Every word sits in a box from 0 (new) to 5. A right answer moves it up a box; a wrong one
 * sends it back to box 1. A word in box 1 is due again the same day, then after 1, 3, 7 and
 * 16 days. The box is also the word's mastery, shown as dots.
 */
import { addDays, type Day } from './dates.ts';

export const TOP_BOX = 5;

/** Days until a word is due again, by the box it has just moved to. */
export const INTERVAL_DAYS: readonly number[] = [0, 0, 1, 3, 7, 16];

export interface WordProgress {
  /** 0 is new; 1 to 5 after the first answer. */
  box: number;
  due: Day;
  /** First-try answers so far. */
  seen: number;
  misses: number;
  lastCorrect: boolean;
}

export function review(
  progress: WordProgress | undefined,
  correct: boolean,
  today: Day,
): WordProgress {
  const box = correct ? Math.min(TOP_BOX, (progress?.box ?? 0) + 1) : 1;
  return {
    box,
    due: addDays(today, INTERVAL_DAYS[box] ?? 0),
    seen: (progress?.seen ?? 0) + 1,
    misses: (progress?.misses ?? 0) + (correct ? 0 : 1),
    lastCorrect: correct,
  };
}

export function isNew(progress: WordProgress | undefined): boolean {
  return !progress || progress.box === 0;
}

export function isDue(progress: WordProgress | undefined, today: Day): boolean {
  return !!progress && progress.box >= 1 && progress.due <= today;
}
