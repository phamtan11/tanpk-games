/**
 * Prints the balance report: how 2,000 reigns end for each simple strategy, which titles they
 * earn, and how often each advisor's advice held up; then the weighing strategy under each
 * policy style. Run with `pnpm --filter @tanpk-games/kingdom-advisor balance`.
 */
import { format, simulate, STRATEGIES, STYLES, weigh } from '../test/simulate.ts';

const runs = Number(process.argv[2] ?? 2_000);
console.log(`${runs} reigns per strategy\n`);
console.log(format(STRATEGIES.map((strategy) => simulate(strategy, runs))));
console.log('\nPolicy styles\n');
console.log(format(STYLES.map((style) => simulate(weigh, runs, 1, style))));
