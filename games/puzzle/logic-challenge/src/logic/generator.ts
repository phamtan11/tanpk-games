/**
 * Grids (docs/logic-challenge-concept.md): generated from a level and a seed, then checked. Any
 * grid that fails a check is thrown away and the generator tries again, from the same seed's
 * sequence, so a level and a seed always give the same grid.
 */
import { createRng, type Rng } from '@tanpk-games/platform';
import { habitsThatSolve, lineOf, seen } from './habits.ts';
import { FEATURES, VALUES, samePiece, type Feature, type Piece } from './pieces.ts';
import { KINDS_FOR, type Fixed, type Rule, type RuleKind } from './rules.ts';
import { fits } from './solver.ts';

export interface Level {
  /** How many features follow a rule; the rest are the same in every piece. */
  readonly rules: number;
  readonly kinds: readonly RuleKind[];
  /** Kinds that must appear: the level that brings in a rule always shows it. */
  readonly need: readonly RuleKind[];
  /** False: the gap is at the bottom right. */
  readonly gapAnywhere: boolean;
  /** 'one': one rule runs down the columns. 'any': each rule may. */
  readonly columns: false | 'one' | 'any';
  /** Features the four pieces differ in. */
  readonly tested: 2 | 3;
}

/** One lever changes at each level (game-design-guidelines.md §5). */
export const LEVELS: readonly Level[] = [
  // 1: one feature stays the same along each row, another steps.
  {
    rules: 2,
    kinds: ['same', 'steps'],
    need: ['same', 'steps'],
    gapAnywhere: false,
    columns: false,
    tested: 2,
  },
  // 2: "takes turns" joins.
  {
    rules: 2,
    kinds: ['same', 'steps', 'turns'],
    need: ['turns'],
    gapAnywhere: false,
    columns: false,
    tested: 2,
  },
  // 3: the gap can be anywhere.
  {
    rules: 2,
    kinds: ['same', 'steps', 'turns'],
    need: [],
    gapAnywhere: true,
    columns: false,
    tested: 2,
  },
  // 4: three features follow rules.
  {
    rules: 3,
    kinds: ['same', 'steps', 'turns'],
    need: [],
    gapAnywhere: true,
    columns: false,
    tested: 3,
  },
  // 5: "adds up" joins.
  {
    rules: 3,
    kinds: ['same', 'steps', 'turns', 'adds'],
    need: ['adds'],
    gapAnywhere: true,
    columns: false,
    tested: 3,
  },
  // 6: one rule runs down the columns.
  {
    rules: 3,
    kinds: ['same', 'steps', 'turns', 'adds'],
    need: [],
    gapAnywhere: true,
    columns: 'one',
    tested: 3,
  },
  // 7: all four features follow rules, along rows or down columns.
  {
    rules: 4,
    kinds: ['same', 'steps', 'turns', 'adds'],
    need: [],
    gapAnywhere: true,
    columns: 'any',
    tested: 3,
  },
];
export const TOP_LEVEL = LEVELS.length;

export interface Grid {
  readonly level: number;
  readonly seed: number;
  readonly rules: readonly Rule[];
  readonly fixed: readonly Fixed[];
  /** Nine pieces, row by row. The one at `gap` is the answer, hidden from the player. */
  readonly cells: readonly Piece[];
  readonly gap: number;
  readonly options: readonly Piece[];
  readonly answer: number;
  /** The features the options differ in, the one the hint shows first. */
  readonly tested: readonly Feature[];
}

const ATTEMPTS = 5000;

function pick<T>(rng: Rng, items: readonly T[]): T {
  const item = items[rng.int(0, items.length - 1)];
  if (item === undefined) throw new RangeError('pick from an empty list');
  return item;
}

type Matrix = number[][];
const transpose = (m: Matrix): Matrix => [0, 1, 2].map((c) => [0, 1, 2].map((r) => m[r]?.[c] ?? 0));

/** A rule's three rows of values, and the rule as made. */
function makeRule(feature: Feature, kind: RuleKind, rng: Rng): { rows: Matrix; rule: Rule } {
  const vals = VALUES[feature];
  const along = 'row' as const;
  if (kind === 'same') {
    // Rows may repeat a value (not all three), so counting values doesn't give the answer away.
    let row: number[];
    do row = [0, 1, 2].map(() => pick(rng, vals));
    while (row[0] === row[1] && row[1] === row[2]);
    return { rows: row.map((v) => [v, v, v]), rule: { kind, feature, along } };
  }
  if (kind === 'steps' && feature !== 'shape') {
    const step = pick(rng, [1, -1] as const);
    const starts = vals.filter((x) => vals.includes(x + step) && vals.includes(x + 2 * step));
    const rows = [0, 1, 2].map(() => {
      const x = pick(rng, starts);
      return [x, x + step, x + 2 * step];
    });
    return { rows, rule: { kind, feature, along, step } };
  }
  if (kind === 'turns') {
    // A Latin square: a cyclic one, its rows and columns shuffled.
    const base = rng.shuffle(vals).slice(0, 3);
    const shift = pick(rng, [1, 2]);
    const cyclic = [0, 1, 2].map((r) => [0, 1, 2].map((k) => base[(k + r * shift) % 3] ?? 0));
    const order = rng.shuffle([0, 1, 2]);
    const rows = rng.shuffle(cyclic).map((row) => order.map((k) => row[k] ?? 0));
    const values = [...base].sort((a, b) => a - b) as [number, number, number];
    return { rows, rule: { kind, feature, along, values } };
  }
  if (kind === 'adds' && feature === 'count') {
    const op = pick(rng, ['plus', 'minus'] as const);
    const triples: number[][] = [];
    for (const a of vals) {
      for (const b of vals) {
        const c = op === 'plus' ? a + b : a - b;
        if (vals.includes(c)) triples.push([a, b, c]);
      }
    }
    const rows: Matrix = [];
    while (rows.length < 3) {
      const t = pick(rng, triples);
      // At least two different rows, so the rule shows.
      if (rows.length === 2 && rows.every((r) => r.join() === t.join())) continue;
      rows.push(t);
    }
    return { rows, rule: { kind, feature, along, op } };
  }
  throw new RangeError(`no ${kind} rule for ${feature}`);
}

function chooseRules(
  level: Level,
  rng: Rng,
): { feature: Feature; kind: RuleKind; along: 'row' | 'column' }[] {
  for (;;) {
    const features = rng.shuffle(FEATURES);
    const chosen: { feature: Feature; kind: RuleKind; along: 'row' | 'column' }[] = [];
    for (const kind of level.need) {
      const feature = pick(
        rng,
        features.filter((f) => KINDS_FOR[f].includes(kind) && !chosen.some((c) => c.feature === f)),
      );
      chosen.push({ feature, kind, along: 'row' });
    }
    for (const feature of features) {
      if (chosen.length >= level.rules) break;
      if (chosen.some((c) => c.feature === feature)) continue;
      const kinds = KINDS_FOR[feature].filter((k) => level.kinds.includes(k));
      chosen.push({ feature, kind: pick(rng, kinds), along: 'row' });
    }
    if (level.columns === 'one') {
      // "Takes turns" holds both ways, so only another kind shows a rule down the columns.
      const able = chosen.filter((c) => c.kind !== 'turns');
      if (able.length === 0) continue;
      pick(rng, able).along = 'column';
    } else if (level.columns === 'any') {
      for (const c of chosen) c.along = pick(rng, ['row', 'column'] as const);
    }
    return chosen;
  }
}

/** The grid for a level (1–7) and a seed. */
export function generate(levelNumber: number, seed: number): Grid {
  const level = LEVELS[levelNumber - 1];
  if (!level) throw new RangeError(`no level ${levelNumber}`);
  const rng = createRng(seed);
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const grid = attemptGrid(levelNumber, level, seed, rng);
    if (grid) return grid;
  }
  throw new Error(`no grid for level ${levelNumber}, seed ${seed}`);
}

function attemptGrid(levelNumber: number, level: Level, seed: number, rng: Rng): Grid | undefined {
  const values = {} as Record<Feature, Matrix>;
  const rules: Rule[] = [];
  for (const { feature, kind, along } of chooseRules(level, rng)) {
    const made = makeRule(feature, kind, rng);
    rules.push({ ...made.rule, along });
    values[feature] = along === 'column' ? transpose(made.rows) : made.rows;
  }
  const fixed: Fixed[] = [];
  for (const feature of FEATURES) {
    if (values[feature]) continue;
    const value = pick(rng, VALUES[feature]);
    values[feature] = [0, 1, 2].map(() => [value, value, value]);
    fixed.push({ feature, value });
  }
  const cells: Piece[] = Array.from({ length: 9 }, (_, i) => {
    const at = (f: Feature) => values[f][Math.floor(i / 3)]?.[i % 3] ?? 0;
    return { shape: at('shape'), count: at('count'), size: at('size'), fill: at('fill') };
  });
  const gap = level.gapAnywhere ? rng.int(0, 8) : 8;
  const answer = cells[gap];
  if (!answer) return undefined;

  // 1. One answer: the eight pieces settle every feature of the missing one.
  for (const f of FEATURES) {
    const fit = fits(cells, gap, f);
    if (fit.length !== 1 || fit[0] !== answer[f]) return undefined;
  }
  // 2. No copying: the answer never repeats a piece in its row or column.
  const line = lineOf(gap);
  if (line.some((i) => samePiece(cells[i] ?? answer, answer) && i !== gap)) return undefined;

  // 3–4. Options. A feature is "countable" when its right value is the only one seen exactly
  // twice: counting to three finds it. Test features that aren't countable first, and never two
  // that are.
  const seenAt = (f: Feature, v: number) => seen(cells, gap, f, v);
  const near = (f: Feature, v: number) => line.filter((i) => cells[i]?.[f] === v).length;
  const countable = (f: Feature) =>
    seenAt(f, answer[f]) === 2 && VALUES[f].every((v) => v === answer[f] || seenAt(f, v) !== 2);
  const needed = rules.filter((r) => level.need.includes(r.kind)).map((r) => r.feature);
  const byPriority = rng
    .shuffle(rules.map((r) => r.feature))
    .sort(
      (a, b) =>
        Number(needed.includes(b)) - Number(needed.includes(a)) ||
        Number(countable(a)) - Number(countable(b)),
    );
  const tested = byPriority.concat(rng.shuffle(fixed.map((x) => x.feature))).slice(0, level.tested);
  if (tested.filter(countable).length > 1) return undefined;

  const wrong = tested.map((f) => {
    const others = VALUES[f].filter((v) => v !== answer[f]);
    // Seen twice exactly when the right value is (unless this is the countable feature), then one
    // the grid shows, then as common and as near the gap as the right value.
    const twice = (v: number) => seenAt(f, v) === 2;
    let pool = others.filter((v) => countable(f) || twice(v) === twice(answer[f]));
    if (pool.length === 0) pool = others;
    const shown = pool.filter((v) => seenAt(f, v) > 0);
    if (shown.length > 0) pool = shown;
    const cost = (v: number) =>
      Math.abs(seenAt(f, v) - seenAt(f, answer[f])) + Math.abs(near(f, v) - near(f, answer[f]));
    const best = Math.min(...pool.map(cost));
    return pick(
      rng,
      pool.filter((v) => cost(v) === best),
    );
  });
  // Balanced: each tested feature is right in exactly two of the four pieces.
  const patterns =
    tested.length === 2
      ? [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ]
      : [
          [0, 0, 0],
          [0, 1, 1],
          [1, 0, 1],
          [1, 1, 0],
        ];
  const options = rng.shuffle(patterns).map((pattern) => {
    const piece = { ...answer };
    tested.forEach((f, i) => {
      if (pattern[i]) piece[f] = wrong[i] ?? piece[f];
    });
    return piece;
  });
  const answerIndex = options.findIndex((o) => samePiece(o, answer));

  // 5. No habit is a reliable way in: at most one may pick the answer outright.
  if (habitsThatSolve(cells, gap, options, answerIndex).length > 1) return undefined;

  return {
    level: levelNumber,
    seed,
    rules,
    fixed,
    cells,
    gap,
    options,
    answer: answerIndex,
    tested,
  };
}
