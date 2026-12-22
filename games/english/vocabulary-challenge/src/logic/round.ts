/**
 * One round: ten words, due reviews first, then new words (docs/first-games-concept.md,
 * "Round structure"). Pure functions over a plain object, so a round in progress is saved
 * after every step and survives a reload.
 *
 * A word missed at its first try comes back two prompts later as a different question type,
 * for practice. Practice answers don't score, count for the streak, move the staircase, or
 * change the word's box.
 */
import { createRng } from '@tanpk-games/platform';
import type { Word, WordSet } from '../content/types.ts';
import type { Day } from './dates.ts';
import {
  buildQuestion,
  QUESTION_TYPES,
  retryType,
  type Question,
  type QuestionType,
} from './questions.ts';
import { isDue, isNew, type WordProgress } from './scheduler.ts';
import { points, multiplier, stars, type Mode } from './scoring.ts';
import { START, step, type Staircase } from './staircase.ts';

export const ROUND_SIZE = 10;
/** Once the player has history: about four due reviews and six new words. */
export const REVIEWS_PER_ROUND = 4;
/** A missed word comes back after this many other prompts (or at the end). */
export const RETRY_AFTER = 2;

export interface Prompt {
  wordId: string;
  type: QuestionType;
  /** A missed word, back for practice. */
  retry: boolean;
}

export interface AnswerRecord {
  wordId: string;
  type: QuestionType;
  retry: boolean;
  correct: boolean;
  /** No answer before the Sprint timer ran out. */
  timedOut: boolean;
  usedHint: boolean;
  points: number;
}

export interface Round {
  /** The pack, or 'daily' for the daily challenge (logic/daily.ts). */
  packId: string;
  /** The daily challenge's day. Only on a daily round. */
  daily?: Day;
  mode: Mode;
  seed: number;
  prompts: Prompt[];
  /** The prompt being asked, or just answered. */
  index: number;
  question: Question;
  /** True between an answer and "Next word". */
  answered: boolean;
  answers: AnswerRecord[];
  streak: number;
  bestStreak: number;
  score: number;
  stair: Staircase;
  /** Words that were new when the round started. */
  newWords: string[];
}

export type Progress = Readonly<Record<string, WordProgress>>;

function wordIn(pack: WordSet, id: string): Word {
  const word = pack.words.find((w) => w.id === id);
  if (!word) throw new Error(`No word "${id}" in pack ${pack.id}`);
  return word;
}

/** Which ten words: due reviews (oldest first), then new words, then early practice. */
export function chooseWords(pack: WordSet, progress: Progress, today: Day, seed: number): string[] {
  const rng = createRng(`${seed}:words`);
  const byDue = (a: Word, b: Word) => {
    const pa = progress[a.id];
    const pb = progress[b.id];
    return (pa?.due ?? '').localeCompare(pb?.due ?? '') || (pa?.box ?? 0) - (pb?.box ?? 0);
  };
  const words = rng.shuffle(pack.words);
  const fresh = words.filter((w) => isNew(progress[w.id]));
  const due = words.filter((w) => isDue(progress[w.id], today)).sort(byDue);
  const ahead = words
    .filter((w) => !isNew(progress[w.id]) && !isDue(progress[w.id], today))
    .sort(byDue);

  const reviewSlots = Math.max(REVIEWS_PER_ROUND, ROUND_SIZE - fresh.length);
  const reviews = due.slice(0, reviewSlots);
  const chosen = [...reviews, ...fresh.slice(0, ROUND_SIZE - reviews.length)];
  for (const word of [...due.slice(reviewSlots), ...ahead]) {
    if (chosen.length >= ROUND_SIZE) break;
    chosen.push(word);
  }
  return chosen.slice(0, ROUND_SIZE).map((w) => w.id);
}

function ask(pack: WordSet, round: Pick<Round, 'seed' | 'stair'>, prompt: Prompt, index: number) {
  const rng = createRng(`${round.seed}:${index}`);
  return buildQuestion(wordIn(pack, prompt.wordId), prompt.type, pack, round.stair.level, rng);
}

export function startRound(
  pack: WordSet,
  progress: Progress,
  mode: Mode,
  today: Day,
  seed: number,
): Round {
  return roundWith(pack, chooseWords(pack, progress, today, seed), progress, mode, seed);
}

/** A round of these words, in this order: what startRound and the daily challenge share. */
export function roundWith(
  pack: WordSet,
  ids: readonly string[],
  progress: Progress,
  mode: Mode,
  seed: number,
): Round {
  // Question types take turns, so no type comes twice in a row (interleaving).
  const offset = createRng(`${seed}:types`).int(0, QUESTION_TYPES.length - 1);
  const prompts: Prompt[] = ids.map((wordId, i) => ({
    wordId,
    type: QUESTION_TYPES[(offset + i) % QUESTION_TYPES.length] ?? 'meaning',
    retry: false,
  }));
  const first = prompts[0];
  if (!first) throw new Error(`No words for a round of ${pack.id}`);
  return {
    packId: pack.id,
    mode,
    seed,
    prompts,
    index: 0,
    question: ask(pack, { seed, stair: START }, first, 0),
    answered: false,
    answers: [],
    streak: 0,
    bestStreak: 0,
    score: 0,
    stair: START,
    newWords: ids.filter((id) => isNew(progress[id])),
  };
}

export interface AnswerInput {
  /** The option picked, or null when the Sprint timer ran out. */
  choice: number | null;
  /** Sprint: the time left on the word's timer. */
  msLeft: number;
  usedHint: boolean;
}

export interface Outcome {
  correct: boolean;
  retry: boolean;
  points: number;
  multiplier: number;
}

export function answer(
  round: Round,
  pack: WordSet,
  input: AnswerInput,
): { round: Round; outcome: Outcome } {
  if (round.answered) throw new Error('This prompt has already been answered');
  const prompt = round.prompts[round.index];
  if (!prompt) throw new Error('The round is over');
  const correct = input.choice === round.question.answer;

  if (prompt.retry) {
    const record = {
      ...prompt,
      correct,
      timedOut: input.choice === null,
      usedHint: input.usedHint,
      points: 0,
    };
    return {
      round: { ...round, answered: true, answers: [...round.answers, record] },
      outcome: { correct, retry: true, points: 0, multiplier: 1 },
    };
  }

  const streak = correct ? round.streak + 1 : 0;
  const earned = points({
    correct,
    mode: round.mode,
    msLeft: input.msLeft,
    usedHint: input.usedHint,
    streak,
  });
  const prompts = [...round.prompts];
  if (!correct) {
    const again: Prompt = {
      wordId: prompt.wordId,
      type: retryType(wordIn(pack, prompt.wordId), prompt.type),
      retry: true,
    };
    prompts.splice(Math.min(round.index + 1 + RETRY_AFTER, prompts.length), 0, again);
  }
  const record: AnswerRecord = {
    ...prompt,
    correct,
    timedOut: input.choice === null,
    usedHint: input.usedHint,
    points: earned,
  };
  return {
    round: {
      ...round,
      prompts,
      answered: true,
      answers: [...round.answers, record],
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      score: round.score + earned,
      stair: step(round.stair, correct),
    },
    outcome: {
      correct,
      retry: false,
      points: earned,
      multiplier: correct ? multiplier(streak) : 1,
    },
  };
}

export function isLastPrompt(round: Round): boolean {
  return round.index >= round.prompts.length - 1;
}

/** Moves to the next prompt after "Next word". */
export function next(round: Round, pack: WordSet): Round {
  if (!round.answered) throw new Error('Answer before moving on');
  if (isLastPrompt(round)) throw new Error('That was the last prompt: finish the round');
  const index = round.index + 1;
  const prompt = round.prompts[index];
  if (!prompt) throw new Error('No next prompt');
  return { ...round, index, answered: false, question: ask(pack, round, prompt, index) };
}

export interface RoundSummary {
  packId: string;
  mode: Mode;
  score: number;
  /** Right at the first try, out of `total` words. */
  correct: number;
  total: number;
  bestStreak: number;
  stars: 0 | 1 | 2 | 3;
  /** New words answered right at the first try. */
  learned: number;
  /** Words missed at the first try: due again today. */
  missed: string[];
}

export function summarize(round: Round): RoundSummary {
  const first = round.answers.filter((a) => !a.retry);
  const correct = first.filter((a) => a.correct).length;
  return {
    packId: round.packId,
    mode: round.mode,
    score: round.score,
    correct,
    total: first.length,
    bestStreak: round.bestStreak,
    stars: stars(correct, first.length),
    learned: first.filter((a) => a.correct && round.newWords.includes(a.wordId)).length,
    missed: first.filter((a) => !a.correct).map((a) => a.wordId),
  };
}
