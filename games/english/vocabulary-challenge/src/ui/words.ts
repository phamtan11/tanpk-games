/**
 * Lookups the screens need: the word behind a question, and what a wrong pick means.
 */
import { packs } from '../content/index.ts';
import type { Word } from '../content/types.ts';
import type { Question } from '../logic/questions.ts';

const words = packs.flatMap((pack) => pack.words);

export function wordById(id: string): Word | undefined {
  return words.find((word) => word.id === id);
}

/**
 * What the player picked, if it isn't the answer and the game knows it: "Migrate means …" for a
 * word from a pack, or the word a definition belongs to.
 */
export function pickedWord(
  question: Question,
  picked: number | null | undefined,
): Word | undefined {
  if (picked === null || picked === undefined || picked === question.answer) return undefined;
  const option = question.options[picked];
  if (option === undefined) return undefined;
  return question.type === 'meaning'
    ? words.find((word) => word.definition === option)
    : words.find((word) => word.lemma.toLowerCase() === option.toLowerCase());
}

/** A pairing to show after an answer, other than the one just asked. */
export function pairingFor(word: Word, question: Question): string | undefined {
  return word.collocations.find((pairing) => pairing !== question.text) ?? word.collocations[0];
}

/** "B1–B2" */
export function levelRange(levels: readonly string[]): string {
  const first = levels[0] ?? '';
  const last = levels.at(-1) ?? '';
  return first === last ? first : `${first}–${last}`;
}
