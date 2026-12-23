/**
 * Today's grids (docs/logic-challenge-concept.md): five grids, levels 3 to 7, the same for
 * everyone that day because the date seeds them. A day's first finish is its result.
 */
import { shortDay, type Day } from '@tanpk-games/platform';
import type { Round } from './round.ts';
import { summarize } from './round.ts';
import type { Result } from './scoring.ts';

export interface DailyResult {
  readonly day: Day;
  readonly score: number;
  readonly right: number;
  readonly total: number;
  readonly results: readonly Result[];
}

export function dailyResult(round: Round): DailyResult | undefined {
  if (round.mode !== 'daily' || round.day === undefined) return undefined;
  const { score, right, total, results } = summarize(round);
  if (results.length < total) return undefined;
  return { day: round.day, score, right, total, results };
}

const SQUARES: Readonly<Record<Result, string>> = { right: '🟦', hint: '🟨', wrong: '⬜' };

/**
 * "Logic Challenge, 24 Dec 2026: 4/5, 1,900 points", a square for each grid (blue right, yellow
 * right after a hint, white missed), and the game's address. It never shows a grid.
 */
export function shareText(result: DailyResult, url: string): string {
  return [
    `Logic Challenge, ${shortDay(result.day)}: ${result.right}/${result.total}, ${result.score.toLocaleString('en')} points`,
    result.results.map((r) => SQUARES[r]).join(''),
    url,
  ].join('\n');
}
