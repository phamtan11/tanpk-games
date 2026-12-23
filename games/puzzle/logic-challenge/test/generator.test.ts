/**
 * The batch test (docs/logic-challenge-concept.md, "Every grid is fair"): many grids at every
 * level, each checked from scratch. LOGIC_GRIDS sets how many per level; `pnpm --filter
 * @tanpk-games/logic-challenge batch` runs 10,000.
 */
import { describe, expect, it } from 'vitest';
import { generate, LEVELS, TOP_LEVEL, type Grid } from '../src/logic/generator.ts';
import { HABITS, habitScores, lineOf, picks, type Habit } from '../src/logic/habits.ts';
import { FEATURES, samePiece } from '../src/logic/pieces.ts';
import { RULE_IDS, ruleId, type RuleId } from '../src/logic/rules.ts';
import { whyWrong } from '../src/logic/round.ts';
import { fits } from '../src/logic/solver.ts';

const PER_LEVEL = Number(process.env.LOGIC_GRIDS ?? 1500);
const seedFor = (level: number, n: number) => (n * 7919 + level * 104729) >>> 0;

interface LevelStats {
  grids: Grid[];
  habits: Record<Habit, number>;
}

const stats: LevelStats[] = LEVELS.map((_, i) => {
  const level = i + 1;
  const grids = Array.from({ length: PER_LEVEL }, (_, n) => generate(level, seedFor(level, n)));
  const habits = Object.fromEntries(HABITS.map((h) => [h, 0])) as Record<Habit, number>;
  for (const g of grids) {
    const scores = habitScores(g.cells, g.gap, g.options);
    for (const habit of HABITS) {
      const top = picks(scores[habit]);
      // Expected success with a random pick among ties.
      if (top.includes(g.answer)) habits[habit] += 1 / top.length;
    }
  }
  return { grids, habits };
});

describe.each(LEVELS.map((level, i) => ({ number: i + 1, level })))(
  'level $number',
  ({ number, level }) => {
    const { grids, habits } = stats[number - 1] as LevelStats;

    it('has exactly one piece that fits every feature, and it is the answer', () => {
      for (const g of grids) {
        const fitting = g.options.flatMap((o, i) =>
          FEATURES.every((f) => fits(g.cells, g.gap, f).includes(o[f])) ? [i] : [],
        );
        expect(fitting, `seed ${g.seed}`).toEqual([g.answer]);
        expect(samePiece(g.options[g.answer]!, g.cells[g.gap]!)).toBe(true);
      }
    });

    it('settles every feature of the missing piece', () => {
      for (const g of grids) {
        for (const f of FEATURES)
          expect(fits(g.cells, g.gap, f), `seed ${g.seed}`).toEqual([g.cells[g.gap]![f]]);
      }
    });

    it('never makes the answer a copy of a piece in its row or column', () => {
      for (const g of grids) {
        for (const i of lineOf(g.gap)) expect(samePiece(g.cells[i]!, g.cells[g.gap]!)).toBe(false);
      }
    });

    it('balances the options: four different pieces, each tested feature right in two', () => {
      for (const g of grids) {
        expect(new Set(g.options.map((o) => JSON.stringify(o))).size).toBe(4);
        expect(g.tested).toHaveLength(level.tested);
        const right = g.options[g.answer]!;
        for (const f of FEATURES) {
          const matches = g.options.filter((o) => o[f] === right[f]).length;
          expect(matches).toBe(g.tested.includes(f) ? 2 : 4);
        }
      }
    });

    it('gives a reason for every wrong piece', () => {
      for (const g of grids) {
        for (let i = 0; i < 4; i++) {
          if (i === g.answer) continue;
          const why = whyWrong(g, i);
          expect(why?.rule, `seed ${g.seed}`).toBeTruthy();
        }
      }
    });

    it('follows the level: its rules, kinds, gap and directions', () => {
      for (const g of grids) {
        expect(g.rules).toHaveLength(level.rules);
        expect(g.fixed).toHaveLength(4 - level.rules);
        for (const r of g.rules) expect(level.kinds).toContain(r.kind);
        for (const kind of level.need) expect(g.rules.map((r) => r.kind)).toContain(kind);
        if (!level.gapAnywhere) expect(g.gap).toBe(8);
        const down = g.rules.filter((r) => r.along === 'column');
        if (level.columns === false) expect(down).toHaveLength(0);
        if (level.columns === 'one') {
          expect(down).toHaveLength(1);
          expect(down[0]?.kind).not.toBe('turns');
        }
      }
      if (level.gapAnywhere) expect(new Set(grids.map((g) => g.gap)).size).toBe(9);
    });

    it(
      number === 1
        ? 'is the warm-up: habits are measured, not held'
        : 'lets no habit pick the right piece in more than half the grids',
      () => {
        const rates = Object.fromEntries(HABITS.map((h) => [h, habits[h] / grids.length]));
        if (number > 1) for (const h of HABITS) expect(rates[h], h).toBeLessThanOrEqual(0.5);
        expect(rates['most like its neighbours']).toBeLessThan(0.7);
      },
    );
  },
);

describe('generator', () => {
  it('gives the same grid for the same level and seed', () => {
    expect(generate(5, 1234)).toEqual(generate(5, 1234));
    expect(generate(5, 1234)).not.toEqual(generate(5, 1235));
  });

  it('refuses levels it does not have', () => {
    expect(() => generate(0, 1)).toThrow(RangeError);
    expect(() => generate(TOP_LEVEL + 1, 1)).toThrow(RangeError);
  });

  it('uses every one of the 13 rules somewhere', () => {
    const used = new Set<RuleId>();
    for (const { grids } of stats)
      for (const g of grids) for (const r of g.rules) used.add(ruleId(r));
    expect([...used].sort()).toEqual([...RULE_IDS].sort());
  });
});
