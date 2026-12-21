import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/content/index.ts';
import {
  all,
  any,
  atLeast,
  below,
  chance,
  flag,
  fx,
  not,
  trait,
  type Choice,
} from '../src/content/types.ts';
import { chanceOf, holds, type Facts } from '../src/logic/conditions.ts';
import {
  applyDeltas,
  difference,
  focusCost,
  focusDeltas,
  odds,
  resolve,
  type ChoiceContext,
} from '../src/logic/resolve.ts';
import { START_METERS } from '../src/logic/run.ts';

const facts: Facts = {
  traits: { linh: 'disengaged', minh: 'eager' },
  flags: { linh_heard: 1, you_bottleneck: 2 },
  meters: { ...START_METERS, delivery: 55 },
};

const context = (overrides: Partial<ChoiceContext> = {}): ChoiceContext => ({
  ...facts,
  seed: 7,
  sceneId: 'test',
  focus: null,
  ...overrides,
});

const choiceIn = (sceneId: string, choiceId: string): Choice => {
  const scene = SCENES.find((s) => s.id === sceneId);
  const choice = scene?.choices.find((c) => c.id === choiceId);
  if (!choice) throw new Error(`No ${sceneId}/${choiceId}`);
  return choice;
};

describe('holds', () => {
  it('checks flags, with a count', () => {
    expect(holds(flag('linh_heard'), facts)).toBe(true);
    expect(holds(flag('linh_bypassed'), facts)).toBe(false);
    expect(holds(flag('you_bottleneck', 2), facts)).toBe(true);
    expect(holds(flag('you_bottleneck', 3), facts)).toBe(false);
  });

  it('checks traits and meters', () => {
    expect(holds(trait('linh:disengaged'), facts)).toBe(true);
    expect(holds(trait('minh:coasting'), facts)).toBe(false);
    expect(holds(atLeast('delivery', 55), facts)).toBe(true);
    expect(holds(atLeast('delivery', 56), facts)).toBe(false);
    expect(holds(below('delivery', 55), facts)).toBe(false);
    expect(holds(below('delivery', 56), facts)).toBe(true);
  });

  it('combines conditions', () => {
    expect(holds(all(), facts)).toBe(true);
    expect(holds(any(), facts)).toBe(false);
    expect(holds(all(flag('linh_heard'), not(flag('linh_bypassed'))), facts)).toBe(true);
    expect(holds(any(flag('linh_bypassed'), trait('minh:coasting')), facts)).toBe(false);
  });

  it('draws chance from the seeded random numbers', () => {
    expect(() => holds(chance(0.5), facts)).toThrow(/seeded/);
    expect(holds(chance(1), facts, createRng(1))).toBe(true);
    expect(holds(chance(0), facts, createRng(1))).toBe(false);
    const draws = (seed: number) =>
      Array.from({ length: 20 }, (_, i) => holds(chance(0.5), facts, createRng(seed + i)));
    expect(draws(1)).toEqual(draws(1));
  });
});

describe('chanceOf', () => {
  it('is 1 or 0 for a condition without chance', () => {
    expect(chanceOf(flag('linh_heard'), facts)).toBe(1);
    expect(chanceOf(trait('minh:coasting'), facts)).toBe(0);
  });

  it('multiplies the chances of independent draws', () => {
    expect(chanceOf(chance(0.3), facts)).toBe(0.3);
    expect(chanceOf(not(chance(0.3)), facts)).toBeCloseTo(0.7);
    expect(chanceOf(all(chance(0.5), chance(0.4)), facts)).toBeCloseTo(0.2);
    expect(chanceOf(any(chance(0.5), chance(0.5)), facts)).toBeCloseTo(0.75);
    expect(chanceOf(all(flag('linh_heard'), chance(0.8)), facts)).toBeCloseTo(0.8);
    expect(chanceOf(all(flag('linh_bypassed'), chance(0.8)), facts)).toBe(0);
  });
});

describe('the Monday focus', () => {
  const oneToOne = choiceIn('1.1', 'one-to-one');
  const quietAfternoons = SCENES.find((s) => s.id === '2.5')?.choices[0] as Choice;
  const range = choiceIn('1.4', 'range');

  it('makes 1:1s cheaper with "Invest in 1:1s"', () => {
    expect(focusCost(oneToOne, 1, 'one-to-ones')).toBe(0);
    expect(focusCost(oneToOne, 1, 'push')).toBe(1);
    expect(focusCost(oneToOne, 0, 'one-to-ones')).toBe(0);
  });

  it('makes focus actions cheaper and stakeholder actions dearer with "Protect focus time"', () => {
    expect(focusCost(quietAfternoons, 1, 'focus-time')).toBe(0);
    expect(focusCost(range, 1, 'focus-time')).toBe(2);
    expect(focusCost(range, 1, null)).toBe(1);
  });

  it('makes Delivery gains and Morale losses larger with "Push for the date"', () => {
    const deltas = { trust: 10, delivery: 5, morale: -10, stakeholder: -5 };
    expect(focusDeltas(deltas, 'push')).toEqual({
      trust: 10,
      delivery: 8,
      morale: -15,
      stakeholder: -5,
    });
    expect(focusDeltas({ delivery: -5, morale: 5 }, 'push')).toEqual({ delivery: -5, morale: 5 });
    expect(focusDeltas(deltas, 'one-to-ones')).toEqual(deltas);
  });
});

describe('resolve', () => {
  it('uses the base choice when no variant holds', () => {
    const resolved = resolve(choiceIn('1.1', 'one-to-one'), {
      ...context(),
      traits: { linh: 'overloaded', minh: 'eager' },
    });
    expect(resolved.cost).toBe(1);
    expect(resolved.outcome).toMatch(/hospital/);
    expect(resolved.effects.set).toEqual(['linh_heard']);
  });

  it('gives the same choice a different outcome for a different person', () => {
    const resolved = resolve(choiceIn('1.1', 'one-to-one'), context());
    expect(resolved.outcome).toMatch(/interviewing/);
    expect(resolved.effects.set).toEqual(['linh_heard', 'linh_flight_risk']);
  });

  it('gives the same choice a different cost after an earlier choice', () => {
    const swap = SCENES.find((s) => s.id === '2.4')?.choices.find((c) => c.id === 'swap') as Choice;
    expect(resolve(swap, context()).cost).toBe(1);
    expect(resolve(swap, context({ flags: { sarah_priority_known: 1 } })).cost).toBe(0);
  });

  it('applies the Monday focus to cost and meters', () => {
    const resolved = resolve(choiceIn('1.1', 'one-to-one'), context({ focus: 'one-to-ones' }));
    expect(resolved.cost).toBe(0);
    const plan = SCENES.find((s) => s.id === '2.2')?.choices.find((c) => c.id === 'plan') as Choice;
    expect(resolve(plan, context({ focus: 'push' })).deltas).toEqual({ delivery: 15, morale: -8 });
  });

  it('resolves chance the same way for the same seed, scene and choice', () => {
    const choice: Choice = {
      ...choiceIn('1.1', 'message'),
      variants: [{ when: chance(0.5), outcome: 'lucky' }],
    };
    const outcomes = (sceneId: string) =>
      Array.from({ length: 40 }, (_, seed) => resolve(choice, context({ seed, sceneId })).outcome);
    expect(outcomes('a')).toEqual(outcomes('a'));
    expect(outcomes('a')).not.toEqual(outcomes('b'));
    expect(outcomes('a')).toContain('lucky');
  });
});

describe('odds', () => {
  const counterOffer = choiceIn('3.4', 'counter-offer');
  const askWhy = choiceIn('3.4', 'ask-why');

  it('has one result, certain, when luck plays no part', () => {
    expect(odds(choiceIn('1.1', 'one-to-one'), facts)).toEqual([{ variant: 0, probability: 1 }]);
    expect(odds(choiceIn('1.1', 'reassign'), facts)).toEqual([{ variant: -1, probability: 1 }]);
  });

  it('gives each variant the chance that it holds and none before it did', () => {
    const offer = odds(counterOffer, facts);
    expect(offer.map((o) => o.variant)).toEqual([0, -1]);
    expect(offer[0]?.probability).toBeCloseTo(0.4);
    expect(offer[1]?.probability).toBeCloseTo(0.6);
    // Linh is disengaged and was listened to: 80% she stays.
    const ask = odds(askWhy, facts);
    expect(ask.map((o) => o.variant)).toEqual([1, -1]);
    expect(ask[0]?.probability).toBeCloseTo(0.8);
    const overloaded = { ...facts, traits: { ...facts.traits, linh: 'overloaded' as const } };
    expect(odds(askWhy, { ...overloaded, flags: {} }).map((o) => o.probability)).toEqual([
      0.5, 0.5,
    ]);
  });

  it('matches how often resolve picks each result', () => {
    const runs = 4000;
    let lucky = 0;
    for (let seed = 0; seed < runs; seed += 1) {
      if (resolve(counterOffer, context({ seed, sceneId: '3.4' })).variant === 0) lucky += 1;
    }
    expect(lucky / runs).toBeGreaterThan(0.37);
    expect(lucky / runs).toBeLessThan(0.43);
  });
});

describe('meters', () => {
  it('keeps every meter within 0–100', () => {
    const meters = { trust: 95, delivery: 3, morale: 50, stakeholder: 50 };
    expect(applyDeltas(meters, { trust: 10, delivery: -5, morale: 5 })).toEqual({
      trust: 100,
      delivery: 0,
      morale: 55,
      stakeholder: 50,
    });
  });

  it('reports only the meters that moved', () => {
    const before = { trust: 95, delivery: 3, morale: 50, stakeholder: 50 };
    const after = applyDeltas(before, fx('T++ D- S+').meters);
    expect(difference(before, after)).toEqual({ trust: 5, delivery: -3, stakeholder: 5 });
  });
});
