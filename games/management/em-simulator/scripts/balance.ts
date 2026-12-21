/**
 * Prints the balance report: how 10,000 runs end for each simple strategy, and the final
 * meter ranges. Run with `pnpm --filter @tanpk-games/em-simulator balance`.
 */
import { format, POLICIES, simulate } from '../test/simulate.ts';

const runs = 10_000;
console.log(`${runs} runs per strategy\n`);
console.log(format(POLICIES.map((policy) => simulate(policy, runs))));
