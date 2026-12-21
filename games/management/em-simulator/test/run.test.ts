import { describe, expect, it } from 'vitest';
import { FRIDAY_RULES, SCENES } from '../src/content/index.ts';
import type { Choice, FocusId } from '../src/content/types.ts';
import { resolve } from '../src/logic/resolve.ts';
import {
  act,
  currentScene,
  drawTraits,
  drawWeek,
  ENERGY_PER_WEEK,
  endingOf,
  newRun,
  options,
  replay,
  rewind,
  sceneById,
  SCENES_PER_WEEK,
  START_METERS,
  stepOf,
  type RunState,
} from '../src/logic/run.ts';

/** Choice ids to pick, by scene id ("3.2/1" for a scene's second decision). */
type Picks = Record<string, string>;

/** Plays on until `stop` holds or the run ends, picking from `picks` or the first free choice. */
function play(
  state: RunState,
  picks: Picks = {},
  focus: FocusId = 'one-to-ones',
  stop: (s: RunState) => boolean = () => false,
): RunState {
  let s = state;
  while (s.phase !== 'ended' && !stop(s)) {
    if (s.phase === 'focus') s = act(s, { type: 'focus', focus });
    else if (s.phase === 'friday') s = act(s, { type: 'next' });
    else {
      const scene = currentScene(s)?.id as string;
      const wanted = picks[s.step === 0 ? scene : `${scene}/${s.step}`];
      const all = options(s);
      const choice =
        all.find((o) => o.choice.id === wanted && o.affordable) ??
        (all.find((o) => o.cost === 0) as (typeof all)[number]);
      s = act(s, { type: 'choose', choice: choice.choice.id });
    }
  }
  return s;
}

const atWeek = (week: number) => (s: RunState) => s.week === week && s.phase === 'scene';

describe('a new run', () => {
  it('starts on Monday of week 1 with full energy and the starting meters', () => {
    const run = newRun(42, 'mentor');
    expect(run).toMatchObject({
      seed: 42,
      mode: 'mentor',
      week: 1,
      phase: 'focus',
      energy: ENERGY_PER_WEEK,
      meters: START_METERS,
      flags: {},
      log: [],
      ending: null,
    });
    expect(currentScene(run)).toBeUndefined();
    expect(options(run)).toEqual([]);
  });

  it('draws the same traits from the same seed, and all four combinations across seeds', () => {
    expect(drawTraits(5)).toEqual(drawTraits(5));
    const seen = new Set(Array.from({ length: 50 }, (_, seed) => JSON.stringify(drawTraits(seed))));
    expect(seen.size).toBe(4);
  });
});

describe('a week', () => {
  it('starts with the Monday focus and four scenes, opening on Linh', () => {
    const run = act(newRun(1, 'real'), { type: 'focus', focus: 'push' });
    expect(run).toMatchObject({ phase: 'scene', focus: 'push', focuses: ['push'], index: 0 });
    expect(run.plan).toHaveLength(SCENES_PER_WEEK);
    expect(run.plan[0]).toBe('1.1');
    expect(currentScene(run)?.id).toBe('1.1');
  });

  it('draws different scenes for different seeds, in the order they happen', () => {
    const facts = { traits: drawTraits(1), flags: {}, meters: START_METERS };
    const plans = new Set(
      Array.from({ length: 30 }, (_, seed) => drawWeek(1, facts, seed, new Set()).join()),
    );
    expect(plans.size).toBeGreaterThan(5);
    const order = SCENES.map((s) => s.id);
    for (const plan of plans) {
      const ids = plan.split(',');
      expect(ids.map((id) => order.indexOf(id))).toEqual(
        ids.map((id) => order.indexOf(id)).sort((a, b) => a - b),
      );
    }
    expect(drawWeek(1, facts, 3, new Set())).toEqual(drawWeek(1, facts, 3, new Set()));
  });

  it("doesn't draw a scene that was already played", () => {
    const facts = { traits: drawTraits(1), flags: {}, meters: START_METERS };
    expect(drawWeek(1, facts, 3, new Set(['1.1']))).not.toContain('1.1');
  });

  it('spends energy, moves meters and remembers the decision', () => {
    const run = act(newRun(1, 'real'), { type: 'focus', focus: 'push' });
    const after = act(run, { type: 'choose', choice: 'one-to-one' });
    expect(after.energy).toBe(ENERGY_PER_WEEK - 1);
    expect(after.meters.trust).toBe(START_METERS.trust + 10);
    expect(after.meters.delivery).toBe(START_METERS.delivery - 5);
    expect(after.flags.linh_heard).toBe(1);
    expect(after.index).toBe(1);
    expect(after.decisions).toEqual([
      expect.objectContaining({
        week: 1,
        sceneId: '1.1',
        step: 0,
        choiceId: 'one-to-one',
        cost: 1,
        change: { trust: 10, delivery: -5 },
      }),
    ]);
    expect(after.decisions[0]?.context.flags).toEqual({});
  });

  it('refuses a choice that costs more than the energy left', () => {
    let run = act(newRun(1, 'real'), { type: 'focus', focus: 'push' });
    run = { ...run, energy: 0 };
    expect(options(run).find((o) => o.choice.id === 'one-to-one')?.affordable).toBe(false);
    expect(() => act(run, { type: 'choose', choice: 'one-to-one' })).toThrow(/energy/);
  });

  it('refuses an unknown choice and an action out of turn', () => {
    const start = newRun(1, 'real');
    const run = act(start, { type: 'focus', focus: 'push' });
    expect(() => act(run, { type: 'choose', choice: 'nope' })).toThrow(/no choice/);
    expect(() => act(start, { type: 'next' })).toThrow(/focus/);
    expect(() => act(run, { type: 'focus', focus: 'push' })).toThrow(/scene/);
    expect(() => act(start, { type: 'focus', focus: 'holiday' as FocusId })).toThrow();
  });

  it('ends on Friday: the delayed effects apply, then the next week starts', () => {
    const friday = play(
      newRun(3, 'real'),
      { '1.1': 'reassign' },
      'push',
      (s) => s.phase === 'friday',
    );
    expect(friday.week).toBe(1);
    expect(friday.fridays).toHaveLength(1);
    const record = friday.fridays[0];
    expect(record?.meters).toEqual(friday.meters);
    for (const effect of record?.effects ?? []) {
      expect(FRIDAY_RULES.map((r) => r.id)).toContain(effect.ruleId);
    }
    const monday = act(friday, { type: 'next' });
    expect(monday).toMatchObject({ week: 2, phase: 'focus', focus: null, plan: [] });
  });
});

describe('delayed consequences', () => {
  const week2 = (picks: Picks, seed = 1) =>
    play(newRun(seed, 'real'), picks, 'one-to-ones', atWeek(2));

  it("opens week 2 with the version of Linh's scene that week 1 earned", () => {
    expect(week2({ '1.1': 'one-to-one' }).plan[0]).toBe('2.1-heard');
    expect(week2({ '1.1': 'reassign' }).plan[0]).toBe('2.1-repair');
    expect(week2({ '1.1': 'stand-up' }).plan[0]).toBe('2.1-repair');
    expect(week2({ '1.1': 'message' }).plan[0]).toBe('2.1-quiet');
  });

  it('brings back the sync risk in week 3 as an incident or a near miss', () => {
    const plans = Array.from({ length: 40 }, (_, seed) => {
      const run = play(newRun(seed, 'real'), { '1.3': 'back-her' }, 'one-to-ones', atWeek(3));
      return { fixed: run.flags.sync_risk_fixed === 1, plan: run.plan };
    });
    for (const { fixed, plan } of plans) {
      expect(plan).toContain(fixed ? '3.2-near-miss' : '3.2');
      expect(plan.filter((id) => id.startsWith('3.3'))).toHaveLength(1);
    }
    expect(plans.some((p) => p.fixed)).toBe(true);
    expect(plans.some((p) => !p.fixed)).toBe(true);
  });

  it("brings Linh's offer in week 3 when she is a flight risk", () => {
    const run = play(
      newRun(2, 'real'),
      { '1.1': 'reassign', '2.1-repair': 'pressure' },
      'push',
      atWeek(3),
    );
    expect(run.flags.linh_flight_risk).toBe(1);
    expect(run.plan).toContain('3.4');
    const repaired = play(
      newRun(2, 'real'),
      { '1.1': 'reassign', '2.1-repair': 'apologise' },
      'push',
      atWeek(3),
    );
    expect(repaired.flags.linh_flight_risk).toBeUndefined();
    expect(repaired.plan).not.toContain('3.4');
  });

  it('pays off a one-time Friday rule on the first Friday only', () => {
    // Week 1's last scene, with the code review fight already settled.
    let run = play(
      newRun(4, 'real'),
      {},
      'push',
      (s) => s.phase === 'scene' && s.index === s.plan.length - 1,
    );
    run = { ...run, flags: { ...run.flags, conflict_resolved: 1 } };
    const rules = (s: RunState, week: number) =>
      s.fridays.find((f) => f.week === week)?.effects.map((e) => e.ruleId) ?? [];
    const end = play(run);
    expect(rules(end, 1)).toContain('reviews-calm-down');
    expect(end.flags.conflict_resolved).toBe(1);
    expect(rules(end, 2)).not.toContain('reviews-calm-down');
    expect(rules(end, 3)).not.toContain('reviews-calm-down');
  });

  it('only escalates to Nam in week 3 when the launch looks at risk', () => {
    const facts = (delivery: number, flags = {}) => ({
      traits: drawTraits(1),
      flags: { sync_risk_fixed: 1, ...flags },
      meters: { ...START_METERS, delivery },
    });
    const week3 = (delivery: number, flags = {}) =>
      drawWeek(3, facts(delivery, flags), 1, new Set()).filter((id) => id.startsWith('3.3'));
    expect(week3(50)).toEqual(['3.3']);
    expect(week3(55)).toEqual(['3.3-check-in']);
    expect(week3(80, { sarah_escalated: 1 })).toEqual(['3.3']);
  });

  it('plays a second decision when a scene has one', () => {
    let run = play(newRun(5, 'real'), { '1.3': 'known-issue' }, 'one-to-ones', atWeek(3));
    run = play(run, {}, 'one-to-ones', (s) => currentScene(s)?.id === '3.2');
    if (run.phase !== 'scene') throw new Error('expected the incident');
    const first = act(run, { type: 'choose', choice: 'promise' });
    expect(first).toMatchObject({ step: 1, index: run.index });
    expect(stepOf(sceneById('3.2'), 1).choices.map((c) => c.id)).toEqual(
      options(first).map((o) => o.choice.id),
    );
    const second = act(first, { type: 'choose', choice: 'credit-trang' });
    expect(second).toMatchObject({ step: 0, index: run.index + 1 });
    expect(second.flags).toMatchObject({ promise_broken: 1, trang_voice: 1 });
  });

  it('lets Linh stay more often when you listened to her in week 1', () => {
    const askWhy = stepOf(sceneById('3.4'), 0).choices.find((c) => c.id === 'ask-why') as Choice;
    const stays = (heard: boolean) => {
      let count = 0;
      for (let seed = 0; seed < 400; seed++) {
        const flags = heard ? { linh_heard: 1, linh_flight_risk: 1 } : { linh_flight_risk: 1 };
        const context = {
          seed,
          sceneId: '3.4',
          traits: drawTraits(seed),
          flags,
          meters: START_METERS,
          focus: null,
        };
        if (resolve(askWhy, context).effects.set.includes('linh_stays')) count++;
      }
      return count / 400;
    };
    expect(stays(true)).toBeGreaterThan(0.7);
    expect(stays(false)).toBeGreaterThan(0.4);
    expect(stays(false)).toBeLessThan(0.6);
  });
});

describe('the end of a run', () => {
  it('ends after the third Friday with an ending', () => {
    const end = play(newRun(9, 'mentor'));
    expect(end.phase).toBe('ended');
    expect(end.week).toBe(3);
    expect(end.fridays).toHaveLength(3);
    expect(end.ending).toBe(endingOf(end));
    expect(() => act(end, { type: 'next' })).toThrow(/ended/);
  });

  it('picks the first ending whose condition holds', () => {
    const traits = drawTraits(1);
    const ending = (meters: Partial<typeof START_METERS>, flags = {}) =>
      endingOf({ traits, flags, meters: { ...START_METERS, ...meters } });
    expect(ending({ delivery: 40 }, { you_bottleneck: 2 })).toBe('bottleneck');
    expect(ending({ delivery: 60 }, { you_bottleneck: 2 })).not.toBe('bottleneck');
    expect(ending({ delivery: 50, trust: 70, morale: 40 })).toBe('trust');
    expect(ending({ delivery: 50, trust: 70 }, { linh_leaves: 1 })).toBe('cost');
    expect(ending({ delivery: 50, trust: 70 }, { linh_leaves_after: 1 })).toBe('cost');
    expect(ending({ delivery: 50, trust: 70 }, { crunch_normalised: 1 })).toBe('cost');
    expect(ending({ delivery: 50, trust: 70, morale: 39 })).toBe('cost');
    expect(ending({ delivery: 80, trust: 40 })).toBe('cost');
    expect(ending({ delivery: 49, trust: 60, morale: 40 })).toBe('late');
    expect(ending({ delivery: 49, trust: 60, morale: 39 })).toBe('lost');
    expect(ending({ delivery: 49, trust: 59 })).toBe('lost');
  });

  it('rebuilds the same run from its seed and actions', () => {
    const end = play(newRun(11, 'real'), { '1.1': 'one-to-one', '1.3': 'back-her' }, 'focus-time');
    expect(replay(11, 'real', end.log)).toEqual(end);
    expect(() => replay(11, 'real', [{ type: 'next' }])).toThrow();
  });
});

describe('scenes', () => {
  it('finds scenes by id and refuses unknown ones', () => {
    expect(sceneById('1.1').title).toBe('Linh goes quiet');
    expect(() => sceneById('9.9')).toThrow(/Unknown/);
    expect(() => stepOf(sceneById('1.1'), 1)).toThrow(/no step/);
  });
});

describe('a "what if" replay', () => {
  it('rewinds to just before a decision, with the same luck', () => {
    const run = play(newRun(11, 'mentor'));
    expect(run.phase).toBe('ended');
    const index = run.decisions.findIndex((d) => d.week === 2);
    const before = rewind(run, index);
    expect(before.phase).toBe('scene');
    expect(before.decisions).toEqual(run.decisions.slice(0, index));
    expect(before.traits).toEqual(run.traits);
    // Making the same decision again gives the same run.
    const again = act(before, { type: 'choose', choice: run.decisions[index]?.choiceId as string });
    expect(again.decisions[index]).toEqual(run.decisions[index]);
  });

  it("rewinds into a scene's second decision", () => {
    // Seed 0 plays 3.2, which has a second decision.
    const run = play(newRun(0, 'mentor'));
    const index = run.decisions.findIndex((d) => d.step === 1);
    expect(index).toBeGreaterThan(0);
    expect(rewind(run, index)).toMatchObject({ step: 1, phase: 'scene' });
    expect(() => rewind(run, run.decisions.length)).toThrow(/no decision/);
  });
});
