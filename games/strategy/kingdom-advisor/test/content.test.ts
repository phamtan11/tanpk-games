/**
 * The content's own checks: every event is well formed, its hidden fact matters, and every
 * informed advisor's advice is right when their belief is. docs/kingdom-advisor-concept.md,
 * "Content model".
 */
import { describe, expect, it } from 'vitest';
import { ADVISORS, EVENTS, NEIGHBOURS, PRINCIPLES, TITLES } from '../src/content/index.ts';
import {
  ADVISOR_IDS,
  DOMAINS,
  NEIGHBOUR_IDS,
  SEASON_NAMES,
  type CouncilEvent,
  type Flag,
} from '../src/content/types.ts';
import { bestOption, verdict } from '../src/logic/verdict.ts';

const informed = (event: CouncilEvent) => event.advice.filter((a) => a.backs[0] !== a.backs[1]);

describe('the court', () => {
  it('has six advisors and three neighbours, each once', () => {
    expect(ADVISORS.map((a) => a.id)).toEqual([...ADVISOR_IDS]);
    expect(NEIGHBOURS.map((n) => n.id)).toEqual([...NEIGHBOUR_IDS]);
  });

  it('gives every advisor a reliability in every domain, and no one is best at everything', () => {
    for (const advisor of ADVISORS) {
      for (const domain of DOMAINS) {
        expect(advisor.reliability[domain]).toBeGreaterThan(0.3);
        expect(advisor.reliability[domain]).toBeLessThan(0.9);
      }
    }
    const best = DOMAINS.map(
      (domain) =>
        ADVISORS.reduce((a, b) => (b.reliability[domain] > a.reliability[domain] ? b : a)).id,
    );
    expect(new Set(best).size).toBeGreaterThan(1);
  });

  it('names every principle and title once', () => {
    expect(new Set(PRINCIPLES.map((p) => p.id)).size).toBe(PRINCIPLES.length);
    expect(new Set(TITLES.map((t) => t.id)).size).toBe(TITLES.length);
    expect(TITLES.at(-1)?.id).toBe('lucky');
  });
});

describe('the events', () => {
  it('number 24: 8 on the economy, 6 military, 6 diplomacy and 4 on the people', () => {
    expect(EVENTS).toHaveLength(24);
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(24);
    const count = (kind: CouncilEvent['kind']) => EVENTS.filter((e) => e.kind === kind).length;
    expect((['economy', 'military', 'diplomacy', 'people'] as const).map(count)).toEqual([
      8, 6, 6, 4,
    ]);
  });

  it('open with one event, in spring', () => {
    const first = EVENTS.filter((e) => e.first);
    expect(first).toHaveLength(1);
    expect(first[0]?.seasons).toEqual(['spring']);
  });

  it.each(EVENTS.map((e) => [e.id, e] as const))('%s is well formed', (_id, event) => {
    expect(event.options.length).toBeGreaterThanOrEqual(2);
    expect(event.options.length).toBeLessThanOrEqual(4);
    expect(new Set(event.options.map((o) => o.id)).size).toBe(event.options.length);
    expect(event.fact.chance).toBeGreaterThan(0.2);
    expect(event.fact.chance).toBeLessThan(0.8);
    for (const season of event.seasons ?? []) expect(SEASON_NAMES).toContain(season);
    expect(event.from ?? 0).toBeLessThan(12);
    for (const option of event.options) {
      if (option.later) expect([1, 2, 3]).toContain(option.later.in);
    }

    expect(event.advice.length).toBeGreaterThanOrEqual(2);
    expect(event.advice.length).toBeLessThanOrEqual(3);
    expect(new Set(event.advice.map((a) => a.who)).size).toBe(event.advice.length);
    const ids = event.options.map((o) => o.id);
    for (const advice of event.advice) {
      for (const backs of advice.backs) expect(ids).toContain(backs);
      // One line if the advisor's agenda decides, two if their belief does.
      expect(typeof advice.says === 'string').toBe(advice.backs[0] === advice.backs[1]);
    }
  });

  it.each(EVENTS.map((e) => [e.id, e] as const))('%s turns on its hidden fact', (_id, event) => {
    expect(bestOption(event, true).id).not.toBe(bestOption(event, false).id);
  });

  it.each(EVENTS.map((e) => [e.id, e] as const))(
    '%s has an informed advisor, who is right when their belief is',
    (_id, event) => {
      expect(informed(event).length).toBeGreaterThanOrEqual(1);
      for (const advice of informed(event)) {
        expect(verdict(event, advice.backs[0], true), advice.who).toBe('right');
        expect(verdict(event, advice.backs[1], false), advice.who).toBe('right');
      }
    },
  );

  it('let every advisor speak, and use every principle', () => {
    const speakers = new Set(EVENTS.flatMap((e) => e.advice.map((a) => a.who)));
    expect([...speakers].sort()).toEqual([...ADVISOR_IDS].sort());
    const principles = new Set(EVENTS.map((e) => e.principle));
    expect([...principles].sort()).toEqual(PRINCIPLES.map((p) => p.id).sort());
  });

  it('only wait on flags that some decision sets', () => {
    const set = new Set<Flag>(
      EVENTS.flatMap((e) =>
        e.options.flatMap((o) =>
          [o.now, o.ifTrue, o.ifFalse, o.later?.effects].flatMap((x) => x?.set ?? []),
        ),
      ),
    );
    for (const event of EVENTS) {
      for (const flag of [event.when?.flag, event.when?.notFlag, event.because?.flag]) {
        if (flag) expect(set, `${event.id} ${flag}`).toContain(flag);
      }
    }
  });
});

describe('the writing', () => {
  const lines = EVENTS.flatMap((e) => [
    { kind: 'heading', text: e.title },
    { kind: 'sentence', text: e.text },
    { kind: 'sentence', text: e.lesson },
    ...e.fact.reveal.map((text) => ({ kind: 'sentence', text })),
    ...(e.because ? [{ kind: 'sentence', text: e.because.text }] : []),
    ...e.options.flatMap((o) => [
      { kind: 'heading', text: o.label },
      { kind: 'decree', text: o.decree },
      ...o.outcome.map((text) => ({ kind: 'sentence', text })),
    ]),
    ...e.advice.flatMap((a) =>
      (typeof a.says === 'string' ? [a.says] : a.says).map((text) => ({ kind: 'sentence', text })),
    ),
  ]);

  it('uses straight quotes and single spaces', () => {
    for (const { text } of lines) {
      expect(text, text).not.toMatch(/[“”‘’]|\s{2}|^\s|\s$/);
    }
  });

  it('starts headings with a capital, decrees in lower case after "Theo lệnh triều đình:"', () => {
    for (const { kind, text } of lines) {
      if (kind === 'heading') expect(text, text).toMatch(/^\p{Lu}.*[^.]$/u);
      if (kind === 'decree') expect(text, text).toMatch(/^\p{Ll}.*[^.]$/u);
      if (kind === 'sentence') expect(text, text).toMatch(/^[\p{Lu}"'].*[.?!]$/u);
    }
  });

  // Decomposed accents can render apart from their letters in a display font.
  it('keeps Vietnamese accents composed (NFC)', () => {
    for (const { text } of lines) expect(text, text).toBe(text.normalize('NFC'));
  });
});
