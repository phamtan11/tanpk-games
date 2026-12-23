/**
 * The solver (docs/logic-challenge-concept.md, "Every grid is fair", rule 1). For a feature, it
 * finds every value that could fill the gap under any rule a player might use, read along rows
 * or down columns. The generator keeps a grid only when exactly one value fits each feature.
 *
 * It knows the game's rules and some looser ones, so it's stricter than the generator: rows that
 * hold the same values in any order (looser than "takes turns"), and steps that may differ from
 * row to row (looser than "steps").
 */
import { ORDERED, type Feature, type Piece } from './pieces.ts';

type Line = readonly [number, number, number];
type Lines = readonly [Line, Line, Line];

/** Values a player could reach for: a count can run past 4, or down to 0, under a rule. */
const IMAGINABLE: Readonly<Record<Feature, readonly number[]>> = {
  shape: [0, 1, 2, 3],
  count: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  size: [0, 1, 2],
  fill: [0, 1, 2],
};

const sorted = (line: Line): string => [...line].sort((a, b) => a - b).join();

/** The tests, each over the three lines (rows, or columns turned into rows). */
export const LINE_TESTS: Readonly<Record<string, (lines: Lines, feature: Feature) => boolean>> = {
  same: (lines) => lines.every(([a, b, c]) => a === b && b === c),
  steps: (lines, f) => ORDERED[f] && lines.every(([a, b, c]) => b !== a && b - a === c - b),
  sameValues: (lines) => lines.every((line) => sorted(line) === sorted(lines[0])),
  plus: (lines, f) => f === 'count' && lines.every(([a, b, c]) => a + b === c),
  minus: (lines, f) => f === 'count' && lines.every(([a, b, c]) => a - b === c),
};

export function rowsOf(values: readonly number[]): Lines {
  const v = (i: number) => values[i] ?? Number.NaN;
  return [
    [v(0), v(1), v(2)],
    [v(3), v(4), v(5)],
    [v(6), v(7), v(8)],
  ];
}

export function columnsOf(values: readonly number[]): Lines {
  const v = (i: number) => values[i] ?? Number.NaN;
  return [
    [v(0), v(3), v(6)],
    [v(1), v(4), v(7)],
    [v(2), v(5), v(8)],
  ];
}

/** The rules a full grid of one feature's values follows, as "test/along" names. */
export function explanations(values: readonly number[], feature: Feature): string[] {
  const found: string[] = [];
  for (const [along, lines] of [
    ['row', rowsOf(values)],
    ['column', columnsOf(values)],
  ] as const) {
    for (const [name, test] of Object.entries(LINE_TESTS)) {
      if (test(lines, feature)) found.push(`${name}/${along}`);
    }
  }
  return found;
}

/** Every value of a feature that could fill the gap under some rule. */
export function fits(cells: readonly Piece[], gap: number, feature: Feature): number[] {
  const values = cells.map((cell) => cell[feature]);
  return IMAGINABLE[feature].filter((value) => {
    values[gap] = value;
    return explanations(values, feature).length > 0;
  });
}
