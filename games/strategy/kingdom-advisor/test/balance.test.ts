/**
 * The balance checks (docs/kingdom-advisor-concept.md, "Tuning"): weighing advice as the game
 * teaches beats following any one advisor and beats chance, no advisor is always right, reigns
 * can end early, and every event and option comes up. `pnpm --filter
 * @tanpk-games/kingdom-advisor balance` prints the full report.
 */
import { describe, expect, it } from 'vitest';
import { EVENTS } from '../src/content/index.ts';
import { ADVISOR_IDS } from '../src/content/types.ts';
import { follow, format, oracle, randomStrategy, simulate, STRATEGIES, weigh } from './simulate.ts';

const runs = 2_000;
const weighed = simulate(weigh, runs);
const random = simulate(randomStrategy, runs);
const followers = ADVISOR_IDS.map((id) => simulate(follow(id), runs));
const report = format([weighed, ...followers, random]);

describe(`${runs} reigns per strategy`, () => {
  it('reward weighing the advice over following any one advisor', () => {
    for (const r of followers) {
      expect(weighed.stability, `${r.strategy}\n${report}`).toBeGreaterThan(r.stability + 3);
      expect(weighed.complete, `${r.strategy}\n${report}`).toBeGreaterThanOrEqual(r.complete);
      expect(weighed.bestChoices, `${r.strategy}\n${report}`).toBeGreaterThan(r.bestChoices);
    }
  });

  it('reward weighing the advice over chance by a wide margin', () => {
    expect(weighed.stability - random.stability, report).toBeGreaterThan(15);
    expect(weighed.bestChoices - random.bestChoices, report).toBeGreaterThan(0.2);
  });

  it('let most careful reigns last, and end some careless ones early', () => {
    expect(weighed.complete, report).toBeGreaterThan(0.9);
    expect(random.revolt, report).toBeGreaterThan(0.05);
    expect(random.bankrupt, report).toBeGreaterThan(0.05);
    expect(random.complete, report).toBeGreaterThan(0.55);
    expect(random.complete, report).toBeLessThan(0.85);
  });

  it('leave room above the careful player', () => {
    const best = simulate(oracle, 500);
    expect(best.complete).toBeGreaterThan(0.99);
    expect(best.stability, report).toBeGreaterThan(weighed.stability + 10);
  });

  it('never let one advisor be right most of the time', () => {
    for (const id of ADVISOR_IDS) {
      expect(weighed.advisors[id], `${id}\n${report}`).toBeGreaterThan(0.25);
      expect(weighed.advisors[id], `${id}\n${report}`).toBeLessThan(0.75);
    }
  });

  it('bring up every event and choose every option', () => {
    for (const event of EVENTS) {
      expect(random.events.get(event.id), event.id).toBeGreaterThan(runs * 0.2);
      for (const option of event.options) {
        expect(
          random.options.get(`${event.id}/${option.id}`),
          `${event.id}/${option.id}`,
        ).toBeGreaterThan(0);
      }
    }
    expect(STRATEGIES).toContain(weigh);
  });

  it('hold 12 to 18 events a reign', () => {
    expect(weighed.eventsPerReign).toBeGreaterThan(12);
    expect(weighed.eventsPerReign).toBeLessThan(18);
  });
});
