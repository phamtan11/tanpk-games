/**
 * What the pack picker and the review deck show: per-pack progress and the words to revisit.
 */
import type { Pack, Word } from '../content/types.ts';
import type { Day } from './dates.ts';
import { isDue, isNew, TOP_BOX, type WordProgress } from './scheduler.ts';
import type { PackRecord } from './save.ts';

/** Box 4 and up: the word has been right over a week or more of spaced reviews. */
export const MASTERED_BOX = 4;

export interface PackProgress {
  total: number;
  /** Words answered at least once. */
  seen: number;
  due: number;
  mastered: number;
  /** Boxes filled out of every word at the top box, from 0 to 1. */
  mastery: number;
  stars: PackRecord['stars'];
}

export function packProgress(
  pack: Pack,
  words: Readonly<Record<string, WordProgress>>,
  record: PackRecord | undefined,
  today: Day,
): PackProgress {
  let seen = 0;
  let due = 0;
  let mastered = 0;
  let boxes = 0;
  for (const word of pack.words) {
    const progress = words[word.id];
    if (!isNew(progress)) seen += 1;
    if (isDue(progress, today)) due += 1;
    if ((progress?.box ?? 0) >= MASTERED_BOX) mastered += 1;
    boxes += progress?.box ?? 0;
  }
  const total = pack.words.length;
  return {
    total,
    seen,
    due,
    mastered,
    mastery: total === 0 ? 0 : boxes / (total * TOP_BOX),
    stars: record?.stars ?? 0,
  };
}

export interface ReviewItem {
  word: Word;
  packId: string;
  progress: WordProgress;
}

/** Words the player got wrong last time, most-missed first. */
export function reviewDeck(
  packs: readonly Pack[],
  words: Readonly<Record<string, WordProgress>>,
): ReviewItem[] {
  return packs
    .flatMap((pack) =>
      pack.words.flatMap((word) => {
        const progress = words[word.id];
        return progress && !progress.lastCorrect ? [{ word, packId: pack.id, progress }] : [];
      }),
    )
    .sort(
      (a, b) => b.progress.misses - a.progress.misses || a.word.lemma.localeCompare(b.word.lemma),
    );
}
