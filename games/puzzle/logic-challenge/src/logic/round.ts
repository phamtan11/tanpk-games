/**
 * A round (docs/logic-challenge-concept.md, "Levels" and "Today's grids"). A round is its seed
 * and results: the levels follow from the results by the staircase, and each grid from its level
 * and seed. So a saved round is rebuilt by replaying it, and today's grids are the same for all.
 */
import { seedFromString, type Day } from '@tanpk-games/platform';
import { generate, TOP_LEVEL, type Grid } from './generator.ts';
import { FEATURES, valueText, type Feature } from './pieces.ts';
import { fixedText, ruleId, ruleText, type RuleId } from './rules.ts';
import { points, type Result } from './scoring.ts';

export const ROUND_LENGTH = 10;
export const DAILY_LEVELS: readonly number[] = [3, 4, 5, 6, 7];

export type RoundMode = 'round' | 'daily';

export interface Round {
  readonly mode: RoundMode;
  readonly seed: number;
  /** Today's grids only: the day they're for. */
  readonly day?: Day;
  /** One per grid answered, in order. */
  readonly results: readonly Result[];
  /** The hint was used on the grid being played, so a reload can't take it back. */
  readonly hinted: boolean;
}

export function startRound(seed: number): Round {
  return { mode: 'round', seed: seed >>> 0, results: [], hinted: false };
}

export const dailySeed = (day: Day): number => seedFromString(`logic-challenge:${day}`);

export function startDaily(day: Day): Round {
  return { mode: 'daily', seed: dailySeed(day), day, results: [], hinted: false };
}

export const roundLength = (round: Round): number =>
  round.mode === 'daily' ? DAILY_LEVELS.length : ROUND_LENGTH;

export const isOver = (round: Round): boolean => round.results.length >= roundLength(round);

/**
 * The staircase: the level of each grid, one more than there are results. Every grid starts at
 * level 1, and each right answer (a hint counts) climbs a level until the first miss. After that,
 * two right in a row climb one level, and a miss drops one.
 */
export function staircase(results: readonly Result[]): number[] {
  const levels = [1];
  let missed = false;
  let run = 0;
  for (const result of results) {
    let level = levels[levels.length - 1] ?? 1;
    if (result === 'wrong') {
      missed = true;
      run = 0;
      level = Math.max(1, level - 1);
    } else if (!missed) {
      level = Math.min(TOP_LEVEL, level + 1);
    } else if (++run === 2) {
      run = 0;
      level = Math.min(TOP_LEVEL, level + 1);
    }
    levels.push(level);
  }
  return levels;
}

export function levelAt(round: Round, index: number): number {
  if (round.mode === 'daily') return DAILY_LEVELS[index] ?? TOP_LEVEL;
  return staircase(round.results.slice(0, index))[index] ?? 1;
}

/** Each grid's seed: the round's seed spread by the grid's place in it. */
export const gridSeed = (seed: number, index: number): number =>
  (seed + Math.imul(index + 1, 0x9e3779b1)) >>> 0;

export function gridAt(round: Round, index: number): Grid {
  return generate(levelAt(round, index), gridSeed(round.seed, index));
}

/** The grid being played (or the last one, once the round is over). */
export function currentGrid(round: Round): Grid {
  return gridAt(round, Math.min(round.results.length, roundLength(round) - 1));
}

export function score(round: Round): number {
  return round.results.reduce((sum, result, i) => sum + points(levelAt(round, i), result), 0);
}

/** What the hint shows: the first tested feature's rule, and the two pieces it rules out. */
export interface Hint {
  readonly feature: Feature;
  readonly text: string;
  readonly crossed: readonly number[];
}

export function hintFor(grid: Grid): Hint {
  const feature = grid.tested[0] ?? 'shape';
  const rule = grid.rules.find((r) => r.feature === feature);
  const fixed = grid.fixed.find((x) => x.feature === feature);
  const text = rule ? ruleText(rule) : fixed ? fixedText(fixed) : '';
  const right = grid.options[grid.answer]?.[feature];
  const crossed = grid.options.flatMap((o, i) => (o[feature] !== right ? [i] : []));
  return { feature, text, crossed };
}

export function useHint(round: Round): Round {
  return isOver(round) ? round : { ...round, hinted: true };
}

export interface Answered {
  readonly round: Round;
  readonly result: Result;
  readonly points: number;
  readonly grid: Grid;
  /** The rules of the features the pieces differed in: found, when the pick was right. */
  readonly found: readonly RuleId[];
}

/** Picks one of the four pieces (0–3). A piece the hint crossed off can't be picked. */
export function answer(round: Round, pick: number): Answered | undefined {
  if (isOver(round)) return undefined;
  const grid = currentGrid(round);
  if (!Number.isInteger(pick) || pick < 0 || pick >= grid.options.length) return undefined;
  if (round.hinted && hintFor(grid).crossed.includes(pick)) return undefined;
  const right = pick === grid.answer;
  const result: Result = right ? (round.hinted ? 'hint' : 'right') : 'wrong';
  const level = levelAt(round, round.results.length);
  const found = right ? grid.rules.filter((r) => grid.tested.includes(r.feature)).map(ruleId) : [];
  return {
    round: { ...round, results: [...round.results, result], hinted: false },
    result,
    points: points(level, result),
    grid,
    found,
  };
}

/** Why a wrong piece is wrong: the first rule it breaks, in the order the grid's rules are listed. */
export interface WhyWrong {
  readonly has: string;
  readonly needs: string;
  readonly rule: string;
}

export function whyWrong(grid: Grid, pick: number): WhyWrong | undefined {
  const piece = grid.options[pick];
  const right = grid.options[grid.answer];
  if (!piece || !right || pick === grid.answer) return undefined;
  for (const feature of FEATURES) {
    if (piece[feature] === right[feature]) continue;
    const rule = grid.rules.find((r) => r.feature === feature);
    const fixed = grid.fixed.find((x) => x.feature === feature);
    return {
      has: valueText(feature, piece[feature]),
      needs: valueText(feature, right[feature]),
      rule: rule ? ruleText(rule) : fixed ? fixedText(fixed) : '',
    };
  }
  return undefined;
}

/** Every rule of a grid in words, the rules first, then the features that never change. */
export function explain(grid: Grid): string[] {
  return grid.rules.map(ruleText).concat(grid.fixed.map(fixedText));
}

export interface RoundSummary {
  readonly score: number;
  /** Grids right, a hint or not. */
  readonly right: number;
  readonly total: number;
  readonly topLevel: number;
  readonly results: readonly Result[];
}

export function summarize(round: Round): RoundSummary {
  return {
    score: score(round),
    right: round.results.filter((r) => r !== 'wrong').length,
    total: roundLength(round),
    topLevel: Math.max(1, ...round.results.map((_, i) => levelAt(round, i))),
    results: round.results,
  };
}
