/**
 * The three MVP question types (docs/first-games-concept.md, "Round structure"):
 * - gap: a work sentence with the word blanked; pick the word.
 * - meaning: the word highlighted in a sentence; pick its definition.
 * - collocation: a common pairing with the word blanked ("___ a risk"); pick the word.
 *
 * Word options are base forms, so gap and collocation questions only use sentences and
 * pairings where the word is in its base form. Content tests check every word has both.
 */
import type { Rng } from '@tanpk-games/platform';
import type { Word, WordSet } from '../content/types.ts';
import type { StairLevel } from './staircase.ts';

export type QuestionType = 'gap' | 'meaning' | 'collocation';
export const QUESTION_TYPES: readonly QuestionType[] = ['gap', 'meaning', 'collocation'];

export interface Question {
  type: QuestionType;
  wordId: string;
  /** The sentence or pairing, with the word in it. */
  text: string;
  /** Where the word is in `text`: blanked for gap and collocation, highlighted for meaning. */
  span: [number, number];
  /** Four options: words, or definitions for a meaning question. */
  options: string[];
  answer: number;
}

export const OPTION_COUNT = 4;

const isLetter = (char: string | undefined) => !!char && /\p{L}/u.test(char);

/** Where `lemma` appears in `text` as whole words, ignoring case. */
export function findWord(text: string, lemma: string): [number, number] | undefined {
  const haystack = text.toLowerCase();
  const needle = lemma.toLowerCase();
  for (let at = haystack.indexOf(needle); at >= 0; at = haystack.indexOf(needle, at + 1)) {
    const end = at + needle.length;
    if (!isLetter(text[at - 1]) && !isLetter(text[end])) return [at, end];
  }
  return undefined;
}

/** Sentences whose gap is the word in its base form. */
export function baseSentences(word: Word): Word['sentences'] {
  return word.sentences.filter(
    ({ text, gap }) => text.slice(...gap).toLowerCase() === word.lemma.toLowerCase(),
  );
}

/** Pairings that contain the word in its base form, with where it is. */
export function collocationSpans(word: Word): { text: string; span: [number, number] }[] {
  return word.collocations.flatMap((text) => {
    const span = findWord(text, word.lemma);
    return span ? [{ text, span }] : [];
  });
}

/** The types this word can be asked as. Meaning always works. */
export function typesFor(word: Word): QuestionType[] {
  return QUESTION_TYPES.filter(
    (type) =>
      type === 'meaning' ||
      (type === 'gap' && baseSentences(word).length > 0) ||
      (type === 'collocation' && collocationSpans(word).length > 0),
  );
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  const item = items[rng.int(0, items.length - 1)];
  if (item === undefined) throw new Error('Nothing to pick from');
  return item;
}

/** Up to `count` distinct options from the pools, in order, none equal to `answer`. */
function fill(answer: string, pools: string[][], count: number): string[] {
  const taken = new Set([answer.toLowerCase()]);
  const chosen: string[] = [];
  for (const pool of pools) {
    for (const option of pool) {
      if (chosen.length === count) return chosen;
      if (taken.has(option.toLowerCase())) continue;
      taken.add(option.toLowerCase());
      chosen.push(option);
    }
  }
  return chosen;
}

export function wordDistractors(word: Word, pack: WordSet, level: StairLevel, rng: Rng): string[] {
  const others = rng.shuffle(pack.words.filter((other) => other.id !== word.id));
  // Another part of speech can't fit the gap. 'phrase' words (idioms like "on track") can fit
  // several kinds of gap, so they are never used as the easy options.
  const otherPos = others
    .filter((other) => other.pos !== word.pos && other.pos !== 'phrase')
    .map((other) => other.lemma);
  const confusables = rng.shuffle(word.confusables);
  const close = level === 2 ? confusables : level === 1 ? confusables.slice(0, 1) : [];
  return fill(
    word.lemma,
    [close, otherPos, others.map((other) => other.lemma), confusables],
    OPTION_COUNT - 1,
  );
}

export function meaningDistractors(
  word: Word,
  pack: WordSet,
  level: StairLevel,
  rng: Rng,
): string[] {
  const others = rng.shuffle(pack.words.filter((other) => other.id !== word.id));
  const samePos = others.filter((other) => other.pos === word.pos);
  const otherPos = others.filter((other) => other.pos !== word.pos);
  const first = level === 0 ? otherPos : samePos;
  return fill(
    word.definition,
    [first, others].map((pool) => pool.map((other) => other.definition)),
    OPTION_COUNT - 1,
  );
}

export function buildQuestion(
  word: Word,
  wanted: QuestionType,
  pack: WordSet,
  level: StairLevel,
  rng: Rng,
): Question {
  const available = typesFor(word);
  const type = available.includes(wanted) ? wanted : 'meaning';
  let text: string;
  let span: [number, number];
  let correct: string;
  let distractors: string[];

  if (type === 'meaning') {
    const sentence = pick(rng, word.sentences);
    ({ text } = sentence);
    span = [...sentence.gap];
    correct = word.definition;
    distractors = meaningDistractors(word, pack, level, rng);
  } else {
    const choice =
      type === 'gap'
        ? (({ text, gap }) => ({ text, span: gap }))(pick(rng, baseSentences(word)))
        : pick(rng, collocationSpans(word));
    ({ text } = choice);
    span = [...choice.span];
    correct = word.lemma;
    distractors = wordDistractors(word, pack, level, rng);
  }

  const options = rng.shuffle([correct, ...distractors]);
  return { type, wordId: word.id, text, span, options, answer: options.indexOf(correct) };
}

/** The type a missed word comes back as: a different one, so it isn't the same question. */
export function retryType(word: Word, missed: QuestionType): QuestionType {
  const available = typesFor(word);
  const order = [...QUESTION_TYPES.slice(QUESTION_TYPES.indexOf(missed) + 1), ...QUESTION_TYPES];
  return order.find((type) => type !== missed && available.includes(type)) ?? missed;
}
