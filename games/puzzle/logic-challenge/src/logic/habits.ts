/**
 * Shallow habits (docs/logic-challenge-concept.md, "Every grid is fair", rule 5): ways to pick a
 * piece without finding the rules. Each scores the four pieces; a habit picks the top score.
 * The generator drops a grid that more than one habit would solve outright, and the tests check
 * that no habit is right in more than half the grids of a level.
 */
import { FEATURES, type Piece } from './pieces.ts';

export const HABITS = [
  'most like its neighbours',
  'least like its neighbours',
  'most common features',
  'least common features',
  'values seen exactly twice',
  'values missing from its row',
] as const;
export type Habit = (typeof HABITS)[number];

/** The other cells of the gap's row and column. */
export function lineOf(gap: number): number[] {
  const row = Math.floor(gap / 3);
  const column = gap % 3;
  const cells = [0, 1, 2].map((k) => row * 3 + k).concat([0, 1, 2].map((k) => k * 3 + column));
  return cells.filter((i) => i !== gap);
}

/** How often a value of a feature shows among the eight pieces. */
export function seen(
  cells: readonly Piece[],
  gap: number,
  feature: keyof Piece,
  value: number,
): number {
  return cells.filter((cell, i) => i !== gap && cell[feature] === value).length;
}

export function habitScores(
  cells: readonly Piece[],
  gap: number,
  options: readonly Piece[],
): Record<Habit, number[]> {
  const line = lineOf(gap);
  const row = Math.floor(gap / 3);
  const rowCells = [0, 1, 2].map((k) => row * 3 + k).filter((i) => i !== gap);
  const like = options.map((o) =>
    line.reduce((sum, i) => sum + FEATURES.filter((f) => cells[i]?.[f] === o[f]).length, 0),
  );
  const common = options.map((o) =>
    FEATURES.reduce((sum, f) => sum + seen(cells, gap, f, o[f]), 0),
  );
  return {
    'most like its neighbours': like,
    'least like its neighbours': like.map((x) => -x),
    'most common features': common,
    'least common features': common.map((x) => -x),
    'values seen exactly twice': options.map(
      (o) => FEATURES.filter((f) => seen(cells, gap, f, o[f]) === 2).length,
    ),
    'values missing from its row': options.map(
      (o) => FEATURES.filter((f) => rowCells.every((i) => cells[i]?.[f] !== o[f])).length,
    ),
  };
}

/** The pieces a habit would pick: those with the top score. */
export function picks(scores: readonly number[]): number[] {
  const best = Math.max(...scores);
  return scores.flatMap((score, i) => (score === best ? [i] : []));
}

/** The habits that pick the right piece alone. */
export function habitsThatSolve(
  cells: readonly Piece[],
  gap: number,
  options: readonly Piece[],
  answer: number,
): Habit[] {
  const scores = habitScores(cells, gap, options);
  return HABITS.filter((habit) => {
    const top = picks(scores[habit]);
    return top.length === 1 && top[0] === answer;
  });
}
