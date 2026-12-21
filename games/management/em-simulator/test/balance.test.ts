/**
 * The balance simulator's checks (roadmap M5): 10,000 random runs reach every ending in 5–50%
 * of runs, and no simple strategy always wins. `pnpm --filter @tanpk-games/em-simulator balance`
 * prints the full report.
 */
import { describe, expect, it } from 'vitest';
import { ENDINGS, SCENES } from '../src/content/index.ts';
import {
  costPolicy,
  format,
  greedyPolicy,
  randomPolicy,
  simulate,
  stylePolicy,
  type Report,
} from './simulate.ts';

const random = simulate(randomPolicy, 10_000);

describe('10,000 random runs', () => {
  it('reach every ending in at least 5% and at most 50% of runs', () => {
    for (const ending of ENDINGS) {
      const share = random.endings[ending.id];
      expect(share, `${ending.id}\n${format([random])}`).toBeGreaterThanOrEqual(0.05);
      expect(share, `${ending.id}\n${format([random])}`).toBeLessThanOrEqual(0.5);
    }
  });

  it('draw every scene and pick every choice', () => {
    for (const scene of SCENES) {
      expect(random.scenes.get(scene.id), scene.id).toBeGreaterThan(0);
      const steps = [scene, ...(scene.then ? [scene.then] : [])];
      steps.forEach((step, index) => {
        for (const choice of step.choices) {
          const key = `${scene.id}/${index}/${choice.id}`;
          expect(random.choices.get(key), key).toBeGreaterThan(0);
        }
      });
    }
  });

  it('end with meters spread across their range', () => {
    for (const range of Object.values(random.meters)) {
      expect(range.max - range.min).toBeGreaterThanOrEqual(60);
    }
  });
});

describe('strategies', () => {
  const runs = 2_000;
  const strategies: Report[] = [
    ...(['coach', 'director', 'shield', 'driver'] as const).map((style) =>
      simulate(stylePolicy(style), runs),
    ),
    simulate(costPolicy('cheapest'), runs),
    simulate(costPolicy('dearest'), runs),
    simulate(greedyPolicy('trust'), runs),
    simulate(greedyPolicy('delivery'), runs),
  ];

  it('never win with one style, the cheapest choices, or chasing one meter', () => {
    // "Winning" is the best ending: the team trusts you and the launch is on track.
    for (const report of strategies) {
      expect(report.endings.trust, `${report.policy}\n${format(strategies)}`).toBeLessThan(0.6);
    }
  });

  const oracle = simulate(greedyPolicy('trust', 'delivery', 'morale', 'stakeholder'), runs);

  it('can win by reading each situation, which a player who saw every effect would', () => {
    // The upper bound: a player who could see the effects and weighed all four meters. It
    // decides one scene at a time and doesn't save energy for later in the week, so a player
    // who plans can do better.
    expect(oracle.endings.trust).toBeGreaterThan(0.6);
  });

  it('runs short of energy sometimes, even when playing well', () => {
    // A manager's time is the scarce thing: the best choices can't all be afforded.
    expect(oracle.shortOfEnergy).toBeGreaterThan(0.05);
    expect(random.shortOfEnergy).toBeGreaterThan(0.03);
  });
});
