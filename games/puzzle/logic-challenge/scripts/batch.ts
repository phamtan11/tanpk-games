/**
 * The batch report: 10,000 grids per level (or the number given), each checked as in
 * test/generator.test.ts, with how often each shallow habit would pick the right piece.
 * Run: pnpm --filter @tanpk-games/logic-challenge batch [grids per level]
 */
import { generate, LEVELS } from '../src/logic/generator.ts';
import { HABITS, habitScores, lineOf, picks } from '../src/logic/habits.ts';
import { FEATURES, samePiece } from '../src/logic/pieces.ts';
import { fits } from '../src/logic/solver.ts';

const perLevel = Number(process.argv[2] ?? 10_000);
const pct = (x: number) => `${Math.round(100 * x)}%`;
let failures = 0;

for (let level = 1; level <= LEVELS.length; level++) {
  const habits = Object.fromEntries(HABITS.map((h) => [h, 0])) as Record<string, number>;
  const started = performance.now();
  let slowest = 0;
  for (let n = 0; n < perLevel; n++) {
    const t = performance.now();
    const g = generate(level, (n * 7919 + level * 104729 + 1) >>> 0);
    slowest = Math.max(slowest, performance.now() - t);
    const fitting = g.options.filter((o) =>
      FEATURES.every((f) => fits(g.cells, g.gap, f).includes(o[f])),
    );
    const copies = lineOf(g.gap).some((i) => samePiece(g.cells[i]!, g.cells[g.gap]!));
    if (fitting.length !== 1 || !samePiece(fitting[0]!, g.options[g.answer]!) || copies) failures++;
    const scores = habitScores(g.cells, g.gap, g.options);
    for (const habit of HABITS) {
      const top = picks(scores[habit]);
      if (top.includes(g.answer)) habits[habit]! += 1 / top.length;
    }
  }
  const ms = (performance.now() - started) / perLevel;
  console.log(
    `Level ${level}: ${perLevel} grids, ${ms.toFixed(1)} ms each with checks, slowest ${slowest.toFixed(0)} ms to make`,
  );
  console.log(`  habits: ${HABITS.map((h) => `${h} ${pct(habits[h]! / perLevel)}`).join(', ')}`);
}
console.log(
  failures === 0 ? 'Every grid has one answer and no copies.' : `${failures} grids failed.`,
);
process.exitCode = failures === 0 ? 0 : 1;
