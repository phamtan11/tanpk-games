import { describe, expect, it } from 'vitest';
import { habitScores, habitsThatSolve, lineOf, picks } from '../src/logic/habits.ts';
import type { Piece } from '../src/logic/pieces.ts';
import { explanations, fits } from '../src/logic/solver.ts';

/** A grid where only `feature` varies, from nine values; the rest are fixed. */
const grid = (counts: number[]): Piece[] =>
  counts.map((count) => ({ shape: 0, count, size: 1, fill: 2 }));

describe('the solver', () => {
  it('finds the one count that continues a step', () => {
    expect(fits(grid([1, 2, 3, 2, 3, 4, 1, 2, 0]), 8, 'count')).toEqual([3]);
  });

  it('finds a missing value that takes turns, wherever the gap is', () => {
    expect(fits(grid([1, 2, 3, 3, 0, 2, 2, 3, 1]), 4, 'count')).toEqual([1]);
  });

  it('finds sums and differences, and works backwards from them', () => {
    expect(fits(grid([1, 2, 3, 2, 2, 4, 1, 1, 0]), 8, 'count')).toEqual([2]);
    expect(fits(grid([3, 1, 2, 4, 3, 1, 0, 2, 2]), 6, 'count')).toEqual([4]);
  });

  it('reads down columns as well as along rows', () => {
    // Each column keeps one count: 1, 4, 2.
    expect(fits(grid([1, 4, 2, 1, 4, 2, 1, 4, 0]), 8, 'count')).toEqual([2]);
    expect(explanations([1, 4, 2, 1, 4, 2, 1, 4, 2], 'count')).toContain('same/column');
  });

  it('reports every value a looser reading allows, so an ambiguous grid is caught', () => {
    // The first two rows step, add up (1 + 2 = 3) and hold 1, 2 and 3. The third row, 2 and 3,
    // steps to 4, adds up to 5, and with 1 holds the same values: three answers, so the generator
    // would throw this grid away.
    expect(fits(grid([1, 2, 3, 1, 2, 3, 2, 3, 0]), 8, 'count')).toEqual([1, 4, 5]);
  });

  it('never lets a shape step: shapes have no order', () => {
    const shapes: Piece[] = [0, 1, 2, 0, 1, 2, 0, 1, 2].map((shape) => ({
      shape,
      count: 1,
      size: 1,
      fill: 1,
    }));
    expect(
      explanations(
        shapes.map((p) => p.shape),
        'shape',
      ),
    ).not.toContain('steps/row');
  });
});

describe('habits', () => {
  it('lists the gap row and column, without the gap', () => {
    expect(lineOf(4).sort()).toEqual([1, 3, 5, 7]);
    expect(lineOf(0).sort()).toEqual([1, 2, 3, 6]);
  });

  it('picks the top scores, with ties', () => {
    expect(picks([1, 3, 3, 0])).toEqual([1, 2]);
  });

  it('finds the habit that copying a neighbour would be', () => {
    const cells = grid([2, 2, 2, 3, 3, 3, 1, 1, 0]);
    cells[8] = { shape: 0, count: 1, size: 1, fill: 2 };
    const options: Piece[] = [
      { shape: 0, count: 1, size: 1, fill: 2 },
      { shape: 0, count: 4, size: 1, fill: 2 },
      { shape: 1, count: 1, size: 1, fill: 2 },
      { shape: 1, count: 4, size: 1, fill: 2 },
    ];
    expect(picks(habitScores(cells, 8, options)['most like its neighbours'])).toEqual([0]);
    expect(habitsThatSolve(cells, 8, options, 0)).toContain('most like its neighbours');
  });
});
