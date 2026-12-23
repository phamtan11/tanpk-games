/**
 * What Logic Challenge saves (storageVersion 1), and the steps that change it. A round is saved
 * as its seed and results, and rebuilt by replaying them. Every step returns a new SaveData,
 * which the game saves at once.
 */
import { isDay, isRecord, type GameResult } from '@tanpk-games/platform';
import { dailyResult, type DailyResult } from './daily.ts';
import { TOP_LEVEL } from './generator.ts';
import {
  dailySeed,
  isOver,
  levelAt,
  roundLength,
  summarize,
  type Answered,
  type Round,
} from './round.ts';
import { RULE_IDS, type RuleId } from './rules.ts';
import { RESULTS, type Result } from './scoring.ts';

export interface SaveData {
  readonly round?: Round;
  /** The best round's points. Today's grids don't count. */
  readonly best: number;
  /** The highest level reached in a round. */
  readonly topLevel: number;
  /** Rules found, in the order of RULE_IDS. */
  readonly found: readonly RuleId[];
  /** The latest day's grids finished. A day's first finish is its result. */
  readonly daily?: DailyResult;
  /** How to play has been shown once, so it isn't shown on its own again. */
  readonly howToSeen: boolean;
}

export const emptySave = (): SaveData => ({ best: 0, topLevel: 0, found: [], howToSeen: false });

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;
const isResult = (value: unknown): value is Result => RESULTS.includes(value as Result);
const isResults = (value: unknown): value is Result[] =>
  Array.isArray(value) && value.every(isResult);

function parseRound(value: unknown): Round | undefined {
  if (!isRecord(value)) return undefined;
  const { mode, seed, day, results, hinted } = value;
  if (!isCount(seed) || seed > 0xffffffff || !isResults(results)) return undefined;
  let round: Round;
  if (mode === 'round') {
    round = { mode, seed, results, hinted: hinted === true };
  } else if (mode === 'daily' && isDay(day) && seed === dailySeed(day)) {
    round = { mode, seed, day, results, hinted: hinted === true };
  } else {
    return undefined;
  }
  return results.length <= roundLength(round) ? round : undefined;
}

function parseDaily(value: unknown): DailyResult | undefined {
  if (!isRecord(value)) return undefined;
  const { day, score, right, total, results } = value;
  if (!isDay(day) || !isCount(score) || !isCount(right) || !isCount(total) || !isResults(results)) {
    return undefined;
  }
  if (results.length !== total || results.filter((r) => r !== 'wrong').length !== right) {
    return undefined;
  }
  return { day, score, right, total, results };
}

/** Reads saved data, keeping what is valid. Saved data is untrusted: the player can edit it. */
export function parseSave(value: unknown): SaveData {
  if (!isRecord(value)) return emptySave();
  const found = Array.isArray(value.found) ? value.found : [];
  const round = parseRound(value.round);
  const daily = parseDaily(value.daily);
  return {
    ...(round ? { round } : {}),
    best: isCount(value.best) ? value.best : 0,
    topLevel: isCount(value.topLevel) ? Math.min(value.topLevel, TOP_LEVEL) : 0,
    found: RULE_IDS.filter((id) => found.includes(id)),
    ...(daily ? { daily } : {}),
    howToSeen: value.howToSeen === true,
  };
}

/** The save with a new round (or today's grids) started. */
export function withRound(save: SaveData, round: Round): SaveData {
  return { ...save, round };
}

export const withHowToSeen = (save: SaveData): SaveData => ({ ...save, howToSeen: true });

/**
 * The save after a pick: the round moves on, right picks add their rules to those found, and a
 * finished round updates the best and the highest level, or records the day's result.
 */
export function withAnswer(save: SaveData, answered: Answered): SaveData {
  const { round } = answered;
  const found = RULE_IDS.filter((id) => save.found.includes(id) || answered.found.includes(id));
  let next: SaveData = { ...save, round, found };
  if (!isOver(round)) return next;
  if (round.mode === 'round') {
    const { score, topLevel } = summarize(round);
    next = {
      ...next,
      best: Math.max(save.best, score),
      topLevel: Math.max(save.topLevel, topLevel),
    };
  } else {
    const result = dailyResult(round);
    if (result && save.daily?.day !== result.day) next = { ...next, daily: result };
  }
  return next;
}

/** Today's result, if today's grids are finished. */
export const dailyDone = (save: SaveData, day: string): DailyResult | undefined =>
  save.daily?.day === day ? save.daily : undefined;

/** What Your shelf shows: "Grid 4 of 10, level 3", "3,400 points, level 6" or "4 of 5, Today's grids". */
export function report(round: Round): GameResult {
  const { score, right, total, topLevel } = summarize(round);
  if (!isOver(round)) {
    const index = round.results.length;
    const where =
      round.mode === 'daily'
        ? `Today's grids, grid ${index + 1} of ${total}`
        : `Grid ${index + 1} of ${total}`;
    return { completed: false, summary: `${where}, level ${levelAt(round, index)}` };
  }
  if (round.mode === 'daily')
    return { completed: true, score, summary: `${right} of ${total}, Today's grids` };
  return {
    completed: true,
    score,
    summary: `${score.toLocaleString('en')} points, level ${topLevel}`,
  };
}
