import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/content/index.ts';
import type { Choice } from '../src/content/types.ts';
import { alternatives, keyMoments, luck, styleProfile, weight } from '../src/logic/report.ts';
import type { ChoiceContext } from '../src/logic/resolve.ts';
import { act, newRun, options, type Decision, type RunState } from '../src/logic/run.ts';

/** Plays week 1 with the given choice ids, or the first free choice where a pick isn't offered. */
function week1(seed: number, picks: readonly string[]): RunState {
  let run = act(newRun(seed, 'real'), { type: 'focus', focus: 'one-to-ones' });
  for (const pick of picks) {
    if (run.phase !== 'scene') break;
    const all = options(run);
    const choice =
      all.find((o) => o.choice.id === pick && o.affordable) ?? all.find((o) => o.cost === 0);
    run = act(run, { type: 'choose', choice: choice?.choice.id as string });
  }
  return run;
}

describe('the Friday retro', () => {
  it('weighs a decision by how far it moved all four meters', () => {
    expect(weight({})).toBe(0);
    expect(weight({ trust: 10, delivery: -5 })).toBe(15);
  });

  it('shows the three decisions that moved the meters most, biggest first', () => {
    const run = week1(4, ['stand-up', 'yes', 'it-holds', 'detailed', 'pair']);
    expect(run.phase).toBe('friday');
    const moments = keyMoments(run, 1);
    expect(moments).toHaveLength(3);
    const weights = moments.map((m) => weight(m.decision.change));
    expect(weights).toEqual([...weights].sort((a, b) => b - a));
    expect(moments[0]?.decision.sceneId).toBe('1.1');
    expect(moments[0]?.index).toBe(0);
    expect(moments.every((m) => run.decisions[m.index] === m.decision)).toBe(true);
    expect(keyMoments(run, 2)).toEqual([]);
  });

  it('can look at the whole run, for the end-of-run report', () => {
    const run = week1(4, ['stand-up', 'yes', 'it-holds', 'detailed', 'pair']);
    expect(keyMoments(run, null, 10)).toHaveLength(run.decisions.length);
    expect(keyMoments(run, null)).toEqual(keyMoments(run, 1));
  });

  it('shows what the other choices would have done at that moment', () => {
    const run = week1(4, ['one-to-one']);
    const decision = run.decisions[0];
    if (!decision) throw new Error('expected a decision');
    const others = alternatives(decision);
    expect(others.map((o) => o.choiceId)).toEqual(['reassign', 'stand-up', 'message']);
    const standUp = others.find((o) => o.choiceId === 'stand-up');
    expect(standUp).toMatchObject({ cost: 0, change: { trust: -15, morale: -5 } });
    // The 1:1 was free with "Invest in 1:1s": the alternatives see the same focus.
    expect(decision.cost).toBe(0);
  });
});

describe('luck', () => {
  const offer = SCENES.find((s) => s.id === '3.4')?.choices.find(
    (c) => c.id === 'counter-offer',
  ) as Choice;
  const context = (seed: number): ChoiceContext => ({
    seed,
    sceneId: '3.4',
    traits: { linh: 'overloaded', minh: 'eager' },
    flags: {},
    meters: { trust: 50, delivery: 50, morale: 50, stakeholder: 50 },
    focus: null,
  });

  it('gives the chance of the result the player got', () => {
    const chances = new Set(Array.from({ length: 20 }, (_, seed) => luck(offer, context(seed))));
    expect([...chances].map((c) => c?.toFixed(1)).sort()).toEqual(['0.4', '0.6']);
  });

  it('is undefined when luck played no part', () => {
    const plain = SCENES[0]?.choices[0] as Choice;
    expect(luck(plain, context(1))).toBeUndefined();
  });
});

describe('the style profile', () => {
  it('counts the kinds of action chosen', () => {
    const run = week1(4, ['one-to-one', 'with-reviews', 'back-her', 'pair']);
    const { counts } = styleProfile(run);
    expect(counts.coach + counts.director + counts.shield + counts.driver).toBe(
      run.decisions.length,
    );
  });

  it('gives a tie to the style chosen most recently', () => {
    const decision = (choiceId: string) => ({ sceneId: '1.1', step: 0, choiceId }) as Decision;
    const run = newRun(1, 'real');
    // "message" is a Coach's choice, "reassign" a Director's.
    const tie = (...ids: string[]) => styleProfile({ ...run, decisions: ids.map(decision) }).top;
    expect(tie('message', 'reassign')).toBe('director');
    expect(tie('reassign', 'message')).toBe('coach');
    expect(tie('reassign', 'message', 'reassign')).toBe('director');
  });
});
