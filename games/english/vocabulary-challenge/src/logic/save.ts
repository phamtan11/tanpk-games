/**
 * What Vocabulary Challenge saves (storageVersion 1), and the steps that change it. Every step
 * returns a new SaveData, which the game saves at once: progress survives a reload mid-round.
 */
import { isRecord } from '@tanpk-games/platform';
import type { Pack, WordSet } from '../content/types.ts';
import { DAILY_ID, dailyResult, dailySet, startDaily, type DailyResult } from './daily.ts';
import { isDay, type Day } from './dates.ts';
import { QUESTION_TYPES } from './questions.ts';
import {
  answer as answerRound,
  next as nextPrompt,
  startRound,
  summarize,
  type AnswerInput,
  type Outcome,
  type Round,
  type RoundSummary,
} from './round.ts';
import { review, TOP_BOX, type WordProgress } from './scheduler.ts';
import type { Mode } from './scoring.ts';

export interface PackRecord {
  /** The most stars won in one round. */
  stars: 0 | 1 | 2 | 3;
  /** The best score in each mode. */
  best: Partial<Record<Mode, number>>;
}

export interface SaveData {
  words: Record<string, WordProgress>;
  packs: Record<string, PackRecord>;
  /** The pack and mode the player chose last, offered again on the title card. */
  choice: { packId: string; mode: Mode };
  round?: Round;
  /** The latest daily challenge finished. A day's first finish is its result. */
  daily?: DailyResult;
}

export function emptySave(packId: string): SaveData {
  return { words: {}, packs: {}, choice: { packId, mode: 'relaxed' } };
}

const isMode = (value: unknown): value is Mode => value === 'relaxed' || value === 'sprint';
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;
const isScore = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function parseWord(value: unknown): WordProgress | undefined {
  if (!isRecord(value)) return undefined;
  const { box, due, seen, misses, lastCorrect } = value;
  if (!isCount(box) || box > TOP_BOX || !isDay(due) || !isCount(seen) || !isCount(misses)) {
    return undefined;
  }
  return { box, due, seen, misses, lastCorrect: lastCorrect === true };
}

function parsePack(value: unknown): PackRecord | undefined {
  if (!isRecord(value)) return undefined;
  const stars = isCount(value.stars) && value.stars <= 3 ? (value.stars as PackRecord['stars']) : 0;
  const best: PackRecord['best'] = {};
  if (isRecord(value.best)) {
    for (const mode of ['relaxed', 'sprint'] as const) {
      const score = value.best[mode];
      if (isScore(score)) best[mode] = score;
    }
  }
  return { stars, best };
}

function parseDaily(value: unknown): DailyResult | undefined {
  if (!isRecord(value)) return undefined;
  const { day, score, correct, total, firstTries } = value;
  const tries = Array.isArray(firstTries) ? (firstTries as unknown[]) : [];
  if (
    !isDay(day) ||
    !isScore(score) ||
    !isCount(correct) ||
    !isCount(total) ||
    tries.length !== total ||
    !tries.every((t) => typeof t === 'boolean') ||
    tries.filter(Boolean).length !== correct
  ) {
    return undefined;
  }
  return { day, score, correct, total, firstTries: tries as boolean[] };
}

/** The words a saved round draws from: its pack, or every pack for a daily round. */
function setOf(value: Record<string, unknown>, packs: readonly Pack[]): WordSet | undefined {
  if (value.packId === DAILY_ID) return isDay(value.daily) ? dailySet(packs) : undefined;
  return value.daily === undefined ? packs.find((p) => p.id === value.packId) : undefined;
}

/** A saved round is only resumed if it still matches its pack's content. */
function parseRound(value: unknown, packs: readonly Pack[]): Round | undefined {
  if (!isRecord(value)) return undefined;
  const pack = setOf(value, packs);
  const ids = new Set(pack?.words.map((w) => w.id));
  const round = value as unknown as Round;
  const promptsOk =
    Array.isArray(round.prompts) &&
    round.prompts.length > 0 &&
    round.prompts.every((p) => isRecord(p) && ids.has(p.wordId) && QUESTION_TYPES.includes(p.type));
  const question = round.question;
  const questionOk =
    isRecord(question) &&
    ids.has(question.wordId) &&
    Array.isArray(question.options) &&
    question.options.every((o) => typeof o === 'string') &&
    isCount(question.answer) &&
    question.answer < question.options.length;
  if (
    !pack ||
    !isMode(round.mode) ||
    !promptsOk ||
    !questionOk ||
    !isCount(round.index) ||
    round.index >= round.prompts.length ||
    !Array.isArray(round.answers) ||
    !isCount(round.streak) ||
    !isScore(round.score)
  ) {
    return undefined;
  }
  return round;
}

/**
 * Reads saved data, which the player could have edited: anything invalid is dropped, and
 * progress on words or packs the game no longer has is kept for if they come back.
 */
export function parseSave(data: unknown, packs: readonly Pack[]): SaveData {
  const fallback = packs[0]?.id ?? '';
  const save = emptySave(fallback);
  if (!isRecord(data)) return save;
  if (isRecord(data.words)) {
    for (const [id, value] of Object.entries(data.words)) {
      const word = parseWord(value);
      if (word) save.words[id] = word;
    }
  }
  if (isRecord(data.packs)) {
    for (const [id, value] of Object.entries(data.packs)) {
      const pack = parsePack(value);
      if (pack) save.packs[id] = pack;
    }
  }
  if (isRecord(data.choice)) {
    const { packId, mode } = data.choice;
    save.choice = {
      packId: packs.some((p) => p.id === packId) ? (packId as string) : fallback,
      mode: isMode(mode) ? mode : 'relaxed',
    };
  }
  const round = parseRound(data.round, packs);
  if (round) save.round = round;
  const daily = parseDaily(data.daily);
  if (daily) save.daily = daily;
  return save;
}

export function begin(save: SaveData, pack: Pack, mode: Mode, today: Day, seed: number): SaveData {
  return {
    ...save,
    choice: { packId: pack.id, mode },
    round: startRound(pack, save.words, mode, today, seed),
  };
}

/** Today's daily challenge. The pack and mode the player chose stay as they were. */
export function beginDaily(save: SaveData, packs: readonly Pack[], today: Day): SaveData {
  return { ...save, round: startDaily(packs, save.words, today) };
}

/** Answers the current prompt. A first try also moves the word between boxes. */
export function respond(
  save: SaveData,
  pack: WordSet,
  input: AnswerInput,
  today: Day,
): { save: SaveData; outcome: Outcome } {
  if (!save.round) throw new Error('No round in progress');
  const { round, outcome } = answerRound(save.round, pack, input);
  const wordId = save.round.question.wordId;
  const words = outcome.retry
    ? save.words
    : { ...save.words, [wordId]: review(save.words[wordId], outcome.correct, today) };
  return { save: { ...save, words, round }, outcome };
}

export function advance(save: SaveData, pack: WordSet): SaveData {
  if (!save.round) throw new Error('No round in progress');
  return { ...save, round: nextPrompt(save.round, pack) };
}

export interface Finished {
  save: SaveData;
  summary: RoundSummary;
  /** The best score for this pack and mode before this round, if there was one. */
  previousBest: number | undefined;
  /** A daily round's result for its day: this round's, or an earlier finish that day's. */
  daily?: DailyResult;
}

/**
 * Ends the round and clears it. A pack round records its stars and best score. A daily round
 * records its result instead, unless that day already has one: the first finish counts.
 */
export function finish(save: SaveData): Finished {
  if (!save.round) throw new Error('No round in progress');
  const summary = summarize(save.round);
  const daily = dailyResult(save.round);
  if (daily) {
    const done: SaveData = { ...save };
    delete done.round;
    const kept = save.daily?.day === daily.day ? save.daily : daily;
    if (!save.daily || save.daily.day < daily.day) done.daily = daily;
    return { save: done, summary, previousBest: undefined, daily: kept };
  }
  const record = save.packs[summary.packId] ?? { stars: 0, best: {} };
  const previousBest = record.best[summary.mode];
  const updated: PackRecord = {
    stars: Math.max(record.stars, summary.stars) as PackRecord['stars'],
    best: { ...record.best, [summary.mode]: Math.max(previousBest ?? 0, summary.score) },
  };
  const done: SaveData = { ...save, packs: { ...save.packs, [summary.packId]: updated } };
  delete done.round;
  return { save: done, summary, previousBest };
}
