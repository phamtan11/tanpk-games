import { describe, expect, it } from 'vitest';
import {
  CAST,
  ENDINGS,
  FLAGS,
  FOCUSES,
  FRIDAY_RULES,
  PRINCIPLES,
  SCENES,
  type Flag,
} from '../src/content/index.ts';
import {
  clearing,
  fx,
  meters,
  STYLES,
  type Choice,
  type Condition,
  type Effects,
  type Scene,
} from '../src/content/types.ts';
import { flagsIn, holds, usesChance } from '../src/logic/conditions.ts';
import { focusCost } from '../src/logic/resolve.ts';
import { FOCUS_IDS, SCENES_PER_WEEK, START_METERS, WEEKS } from '../src/logic/run.ts';

const steps = (scene: Scene) => [scene, ...(scene.then ? [scene.then] : [])];
const allChoices = SCENES.flatMap((scene) => steps(scene).flatMap((step) => step.choices));
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Every set of effects in the content: choices, their variants, and Friday rules. */
const allEffects: Effects[] = [
  ...allChoices.flatMap((c) => [c.effects, ...(c.variants ?? []).flatMap((v) => v.effects ?? [])]),
  ...FRIDAY_RULES.map((rule) => rule.effects),
];
const setFlags = new Set<Flag>(allEffects.flatMap((effects) => effects.set));

/** Every condition in the content, with where it is. */
const conditions: { where: string; condition: Condition; chanceAllowed: boolean }[] = [
  ...SCENES.flatMap((scene) =>
    scene.when ? [{ where: `scene ${scene.id}`, condition: scene.when, chanceAllowed: false }] : [],
  ),
  ...SCENES.flatMap((scene) =>
    steps(scene).flatMap((step) =>
      step.choices.flatMap((choice) =>
        (choice.variants ?? []).map((variant) => ({
          where: `${scene.id}/${choice.id}`,
          condition: variant.when,
          chanceAllowed: true,
        })),
      ),
    ),
  ),
  ...FRIDAY_RULES.map((rule) => ({
    where: `rule ${rule.id}`,
    condition: rule.when,
    chanceAllowed: false,
  })),
  ...ENDINGS.map((ending) => ({
    where: `ending ${ending.id}`,
    condition: ending.when,
    chanceAllowed: false,
  })),
];

describe('meters()', () => {
  it('reads the outline notation', () => {
    expect(meters('T++ D-')).toEqual({ trust: 10, delivery: -5 });
    expect(meters('S+, M−−−')).toEqual({ stakeholder: 5, morale: -15 });
    expect(meters('')).toEqual({});
  });

  it('rejects anything else', () => {
    for (const bad of ['T', 'X+', 'T++++', 'T+ T-', 'T+-', 'trust+']) {
      expect(() => meters(bad), bad).toThrow();
    }
  });

  it('builds effects that set and clear flags', () => {
    const effects = clearing(fx('D+', 'linh_heard'), 'linh_flight_risk');
    expect(effects).toEqual({
      meters: { delivery: 5 },
      set: ['linh_heard'],
      clear: ['linh_flight_risk'],
    });
  });
});

describe('scenes', () => {
  it('has the 18 scenes of the outline, 6 a week, with every version of each', () => {
    const slots = new Set(SCENES.map((scene) => scene.slot));
    expect(slots.size).toBe(18);
    for (let week = 1; week <= WEEKS; week++) {
      const inWeek = new Set(SCENES.filter((s) => s.weeks[0] === week).map((s) => s.slot));
      expect(inWeek.size).toBe(6);
    }
    expect(SCENES.filter((scene) => scene.slot !== scene.id).map((scene) => scene.id)).toEqual([
      '2.1-heard',
      '2.1-repair',
      '2.1-quiet',
      '3.1-demo',
      '3.2-near-miss',
      '3.3-check-in',
    ]);
  });

  it('gives every scene a unique id that starts with its outline number', () => {
    expect(new Set(SCENES.map((scene) => scene.id)).size).toBe(SCENES.length);
    for (const scene of SCENES) {
      expect(scene.id.startsWith(scene.slot), scene.id).toBe(true);
      expect(scene.slot.startsWith(`${scene.weeks[0]}.`), scene.id).toBe(true);
      expect(scene.weeks[0]).toBeGreaterThanOrEqual(1);
      expect(scene.weeks[1]).toBeLessThanOrEqual(WEEKS);
    }
  });

  it('keeps each week in time order, Monday to Friday', () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    for (let week = 1; week <= WEEKS; week++) {
      const times = SCENES.filter((s) => s.weeks[0] === week).map((s) => {
        const [day, clock] = s.time.split(', ') as [string, string];
        const [hours, minutes] = clock.split(':').map(Number) as [number, number];
        expect(days, s.id).toContain(day);
        return days.indexOf(day) * 24 * 60 + hours * 60 + minutes;
      });
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
  });

  it('has a cast, tags and text of a readable length', () => {
    for (const scene of SCENES) {
      expect(scene.cast.length, scene.id).toBeGreaterThan(0);
      for (const person of scene.cast) expect(CAST[person], scene.id).toBeDefined();
      expect(scene.tags.length, scene.id).toBeGreaterThan(0);
      for (const step of steps(scene)) {
        expect(words(step.setup), scene.id).toBeLessThanOrEqual(45);
      }
      expect(words(scene.note), scene.id).toBeLessThanOrEqual(30);
    }
  });

  it('writes titles in sentence case', () => {
    const names = new Set([...Object.values(CAST).map((c) => c.name), 'CSV', 'Saturday']);
    for (const title of [...SCENES.map((s) => s.title), ...ENDINGS.map((e) => e.title)]) {
      const [first, ...rest] = title.split(' ') as [string, ...string[]];
      expect(first[0], title).toMatch(/[A-Z]/);
      for (const word of rest) {
        const bare = word.replace(/[^A-Za-z]/g, '').replace(/s$/, '');
        if (/^[A-Z]/.test(word)) expect(names, title).toContain(bare);
      }
    }
  });

  it('is all draft until an engineering manager has reviewed it', () => {
    expect(SCENES.every((scene) => scene.status === 'draft')).toBe(true);
  });
});

describe('choices', () => {
  it('has two to four choices a decision, with unique ids', () => {
    for (const scene of SCENES) {
      for (const step of steps(scene)) {
        expect(step.choices.length, scene.id).toBeGreaterThanOrEqual(2);
        expect(step.choices.length, scene.id).toBeLessThanOrEqual(4);
        expect(new Set(step.choices.map((c) => c.id)).size, scene.id).toBe(step.choices.length);
      }
    }
  });

  it('gives every choice a note, a principle and a style', () => {
    for (const choice of allChoices) {
      expect(choice.note.length, choice.id).toBeGreaterThan(0);
      expect(PRINCIPLES[choice.principle], choice.id).toBeDefined();
      expect(STYLES, choice.id).toContain(choice.style);
    }
  });

  it('keeps labels, outcomes and notes short', () => {
    const outcomes = allChoices.flatMap((c) => [
      c.outcome,
      ...(c.variants ?? []).flatMap((v) => v.outcome ?? []),
    ]);
    for (const choice of allChoices) {
      expect(words(choice.label), choice.label).toBeLessThanOrEqual(16);
      expect(words(choice.note), choice.note).toBeLessThanOrEqual(25);
    }
    for (const outcome of outcomes) expect(words(outcome), outcome).toBeLessThanOrEqual(30);
  });

  it('always leaves a free choice, whatever the Monday focus', () => {
    // Running out of energy forces cheaper options, but never leaves a scene unplayable.
    for (const scene of SCENES) {
      for (const step of steps(scene)) {
        for (const focus of FOCUS_IDS) {
          const free = step.choices.filter((c: Choice) => focusCost(c, c.cost, focus) === 0);
          expect(free.length, `${scene.id} with ${focus}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('only changes what a variant says it changes', () => {
    for (const choice of allChoices) {
      for (const variant of choice.variants ?? []) {
        const changes = [variant.cost, variant.effects, variant.outcome].filter(
          (field) => field !== undefined,
        );
        expect(changes.length, choice.id).toBeGreaterThan(0);
      }
    }
  });

  it('moves a meter by at most a very large step', () => {
    for (const effects of allEffects) {
      for (const value of Object.values(effects.meters)) {
        expect(Math.abs(value)).toBeLessThanOrEqual(15);
      }
    }
  });
});

describe('flags and conditions', () => {
  it('sets every flag that is checked somewhere', () => {
    for (const { where, condition } of conditions) {
      for (const name of flagsIn(condition))
        expect(setFlags, `${name} in ${where}`).toContain(name);
    }
  });

  it('sets every flag on the list', () => {
    expect([...setFlags].sort()).toEqual([...FLAGS].sort());
  });

  it('uses chance only in variants, where the engine supplies a seed', () => {
    for (const { where, condition, chanceAllowed } of conditions) {
      if (!chanceAllowed) expect(usesChance(condition), where).toBe(false);
    }
  });

  it('never has two versions of a scene that can be drawn at once', () => {
    // Versions of one slot have conditions that exclude each other. Check every combination
    // of the flags they look at.
    for (const slot of new Set(SCENES.map((scene) => scene.slot))) {
      const versions = SCENES.filter((scene) => scene.slot === slot);
      if (versions.length < 2) continue;
      const names = [...new Set(versions.flatMap((v) => (v.when ? flagsIn(v.when) : [])))];
      for (let mask = 0; mask < 2 ** names.length; mask++) {
        const flags = Object.fromEntries(
          names.filter((_, i) => mask & (1 << i)).map((name) => [name, 1]),
        );
        const facts = {
          traits: { linh: 'overloaded', minh: 'eager' } as const,
          flags,
          meters: START_METERS,
        };
        const drawn = versions.filter((v) => !v.when || holds(v.when, facts));
        expect(drawn.length, `${slot} with ${JSON.stringify(flags)}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('never needs more than a week of scenes', () => {
    for (let week = 1; week <= WEEKS; week++) {
      const slots = new Set(
        SCENES.filter((s) => s.weeks[0] === week && (s.pin || s.when)).map((s) => s.slot),
      );
      expect(slots.size, `week ${week}`).toBeLessThanOrEqual(SCENES_PER_WEEK);
    }
  });
});

describe('endings, Friday rules and the Monday focus', () => {
  it('has five endings, and the last one always holds', () => {
    expect(ENDINGS.map((e) => e.id)).toEqual(['bottleneck', 'trust', 'cost', 'late', 'lost']);
    const last = ENDINGS.at(-1) as (typeof ENDINGS)[number];
    expect(last.when).toEqual({ all: [] });
  });

  it('gives every Friday rule a unique id and some text', () => {
    expect(new Set(FRIDAY_RULES.map((r) => r.id)).size).toBe(FRIDAY_RULES.length);
    for (const rule of FRIDAY_RULES) expect(words(rule.text)).toBeLessThanOrEqual(25);
  });

  it('offers the three Monday focuses', () => {
    expect(FOCUSES.map((f) => f.id)).toEqual(FOCUS_IDS);
  });
});
