import { describe, expect, it } from 'vitest';
import { ADVISORS, EVENTS } from '../src/content/index.ts';
import { ADVISOR_IDS, DOMAINS } from '../src/content/types.ts';
import { START } from '../src/logic/kingdom.ts';
import {
  apply,
  believes,
  current,
  DEBT_SEASONS,
  draftPolicy,
  drawFacts,
  drawReliability,
  eventById,
  hear,
  HUNGER,
  MAX_TWO_EVENT_SEASONS,
  RELIABILITY_SHIFT,
  replay,
  SEASONS,
  start,
  type ReignState,
} from '../src/logic/reign.ts';
import { HIGH_TAX_UNHAPPY, seasonName, type Policy } from '../src/logic/season.ts';
import { play, sensible, weigh } from './simulate.ts';

/** Decides each of the season's events with its first option, up to the policy step. */
function council(state: ReignState): ReignState {
  let s = state;
  while (s.phase === 'council')
    s = apply(s, { type: 'decide', option: current(s)!.event.options[0]!.id });
  return s;
}

const hold = (state: ReignState, changes: Partial<Policy> = {}): Policy => ({
  ...draftPolicy(state),
  ...changes,
});
const end = (state: ReignState, changes: Partial<Policy> = {}) =>
  apply(state, { type: 'end', policy: hold(state, changes) });

/** The state at the policy step, with some measures changed. */
function at(state: ReignState, measures: Partial<ReignState['kingdom']['measures']>): ReignState {
  const s = council(state);
  return { ...s, kingdom: { ...s.kingdom, measures: { ...s.kingdom.measures, ...measures } } };
}

describe('a new reign', () => {
  it('opens in spring with the granaries, from the starting kingdom', () => {
    const s = start(1);
    expect(s).toMatchObject({
      seed: 1,
      season: 0,
      phase: 'council',
      plan: ['granaries'],
      index: 0,
      end: null,
    });
    expect(s.kingdom).toBe(START);
    expect(s.history).toEqual([START.measures]);
    expect(s.twoEventSeasons.length).toBeLessThanOrEqual(MAX_TWO_EVENT_SEASONS);
    expect(s.twoEventSeasons.every((n) => n >= 1 && n < SEASONS)).toBe(true);
    expect(start(1)).toEqual(s);
  });

  it("shifts each advisor's reliability a little, the same way in every domain", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const table = drawReliability(seed);
      for (const advisor of ADVISORS) {
        const values = DOMAINS.map((d) => table[advisor.id][d]);
        for (const value of values) {
          expect(value).toBeGreaterThanOrEqual(0.3);
          expect(value).toBeLessThanOrEqual(0.92);
        }
        // Away from the bounds, every domain moves by the same amount.
        const shifts = DOMAINS.filter(
          (d) => table[advisor.id][d] > 0.3 && table[advisor.id][d] < 0.92,
        ).map((d) => table[advisor.id][d] - advisor.reliability[d]);
        for (const shift of shifts)
          expect(Math.abs(shift)).toBeLessThanOrEqual(RELIABILITY_SHIFT + 1e-9);
        expect(Math.max(...shifts) - Math.min(...shifts)).toBeLessThan(1e-9);
      }
    }
    expect(drawReliability(1)).not.toEqual(drawReliability(2));
  });

  it('draws every hidden fact at the start, from its base rate', () => {
    const facts = drawFacts(4);
    expect(Object.keys(facts).sort()).toEqual(EVENTS.map((e) => e.id).sort());
    let trueShare = 0;
    for (let seed = 1; seed <= 400; seed++) trueShare += drawFacts(seed).granaries ? 1 : 0;
    expect(trueShare / 400).toBeGreaterThan(0.4);
    expect(trueShare / 400).toBeLessThan(0.6);
  });

  it('lets each advisor believe the truth about as often as they are reliable', () => {
    const event = eventById('loan');
    let right = 0;
    for (let seed = 1; seed <= 600; seed++) {
      const s = start(seed);
      if (believes(s, event, 'odran') === s.facts.loan) right++;
    }
    expect(right / 600).toBeGreaterThan(0.75);
    expect(() => eventById('nope')).toThrow('Unknown event "nope"');
  });

  it('gives the advice each advisor backs for what they believe', () => {
    const s = start(5);
    const event = eventById('granaries');
    for (const heard of hear(s, event)) {
      const advice = event.advice.find((a) => a.who === heard.who)!;
      expect(heard.backs).toBe(advice.backs[heard.believes ? 0 : 1]);
      expect(typeof heard.says).toBe('string');
    }
    expect(current(s)?.event.id).toBe('granaries');
  });
});

describe('the council and the policy step', () => {
  it('records a decision, applies its known effects, and moves on', () => {
    const s = apply(start(1), { type: 'decide', option: 'now' });
    expect(s.phase).toBe('policy');
    expect(s.kingdom.measures).toMatchObject({ gold: 960, food: 9 });
    expect(s.decisions).toEqual([
      { season: 0, event: 'granaries', option: 'now', heard: current(start(1))!.heard },
    ]);
    expect(current(s)).toBeNull();
    expect(s.log).toEqual([{ type: 'decide', option: 'now' }]);
  });

  it('refuses actions that do not fit', () => {
    const s = start(1);
    expect(() => apply(s, { type: 'decide', option: 'nope' })).toThrow('has no option "nope"');
    expect(() => end(s)).toThrow("Can't end the season in the council phase");
    expect(() => apply(s, { type: 'next' })).toThrow("Can't go on in the council phase");
    const p = council(s);
    expect(() => apply(p, { type: 'decide', option: 'now' })).toThrow(
      "Can't decide in the policy phase",
    );
    expect(() => apply(p, { type: 'end', policy: { ...hold(p), tax: 'none' as never } })).toThrow(
      'Not a policy',
    );
    expect(() =>
      apply(p, { type: 'end', policy: { ...hold(p), trade: { sael: true } as never } }),
    ).toThrow('Not a policy');
  });

  it('starts the policy step from the last policy and the trade as it stands', () => {
    const p = council(start(1));
    expect(draftPolicy(p)).toEqual({ tax: 'fair', army: 'hold', trade: START.trade });
    const next = council(end(p, { tax: 'high', army: 'raise' }));
    expect(draftPolicy(next)).toMatchObject({ tax: 'high', army: 'raise' });
  });
});

describe('the end of a season', () => {
  it('collects the ledger, harvests, resolves the decisions, and draws the next season', () => {
    const p = council(start(1));
    const s = end(p);
    const record = s.seasons[0]!;
    expect(record.season).toBe(0);
    expect(record.ledger.total).toBe(260 + 120 + 60 - 300 - 140);
    expect(record.before).toEqual(p.kingdom.measures);
    expect(record.after).toEqual(s.kingdom.measures);
    expect(record.relations).toEqual(s.kingdom.relations);
    expect(record.threats).toEqual(s.kingdom.threats);
    expect(record.harvest).toBeGreaterThanOrEqual(1);
    expect(record.harvest).toBeLessThanOrEqual(3);
    const decision = s.decisions[0]!;
    expect(decision.fact).toBe(s.facts.granaries);
    expect(decision.chosen).toBeDefined();
    expect(Object.keys(decision.verdicts!).sort()).toEqual(['odran', 'tomas', 'wren']);
    expect(s.season).toBe(1);
    expect(s.history).toHaveLength(2);
    expect(['council', 'policy']).toContain(s.phase);
  });

  it('only draws events that fit the season and the kingdom, each once a reign', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = play(seed, weigh);
      const seen = s.decisions.map((d) => d.event);
      expect(new Set(seen).size).toBe(seen.length);
      for (const d of s.decisions) {
        const event = eventById(d.event);
        expect(d.season).toBeGreaterThanOrEqual(event.from ?? 0);
        if (event.seasons) expect(event.seasons).toContain(seasonName(d.season));
      }
    }
  });

  it('opens trade with a willing neighbour, and closing it costs goodwill', () => {
    const p = council(start(1));
    const s = end(p, { trade: { sael: false, kerrowan: true, dunmarch: true } });
    expect(s.seasons[0]).toMatchObject({
      opened: ['kerrowan'],
      refused: ['dunmarch'],
      closed: ['sael'],
    });
    expect(s.kingdom.trade).toEqual({ sael: false, kerrowan: true, dunmarch: false });
    expect(s.kingdom.relations.sael).toBeLessThan(p.kingdom.relations.sael);
  });

  it('makes high taxes on an unhappy people cost stability', () => {
    const p = at(start(1), { happiness: HIGH_TAX_UNHAPPY.below - 1, stability: 50 });
    const fair = end(p).seasons[0]!;
    const high = end(p, { tax: 'high' }).seasons[0]!;
    expect(high.after.stability).toBeLessThan(fair.after.stability);
  });

  it('brings the army its new soldiers two seasons after paying for them', () => {
    let s = council(start(3));
    s = council(end(s, { army: 'raise' }));
    expect(s.pending.some((p) => p.from === 'army' && p.due === 2)).toBe(true);
    s = council(end(s, { army: 'hold' }));
    const arrived = end(s).seasons[2]!.arrived;
    expect(arrived).toContainEqual({ due: 2, effects: { military: 6 }, from: 'army' });
  });

  it('settles every effect still to come at the end of the reign', () => {
    const s = play(9, weigh);
    expect(s.end).toBe('complete');
    expect(s.pending).toEqual([]);
    expect(s.seasons).toHaveLength(SEASONS);
  });

  it('costs happiness when the food runs out', () => {
    const p = at(start(1), { food: 0 });
    const s = end(p);
    if (s.seasons[0]!.hungry)
      expect(s.kingdom.measures.happiness).toBeLessThanOrEqual(
        p.kingdom.measures.happiness + HUNGER + 4,
      );
    const starving = end(at(start(1), { food: -10 }));
    expect(starving.seasons[0]!.hungry).toBe(true);
    expect(starving.kingdom.measures.food).toBe(0);
  });

  it('ends the reign in a revolt when stability reaches 0', () => {
    const s = end(at(start(1), { stability: 1, happiness: 10, food: 0 }));
    expect(s).toMatchObject({ phase: 'ended', end: 'revolt' });
    expect(() => apply(s, { type: 'next' })).toThrow("Can't go on in the ended phase");
  });

  it(`ends the reign in bankruptcy after ${DEBT_SEASONS} seasons in debt`, () => {
    let s = end(at(start(1), { gold: -3000 }));
    expect(s.debt).toBe(1);
    expect(s.end).toBeNull();
    s = end(council(s));
    expect(s).toMatchObject({ phase: 'ended', end: 'bankrupt', debt: 2 });
  });

  it('pauses at the end of each year, then goes on', () => {
    let s = start(2);
    for (let i = 0; i < 4; i++) s = end(council(s));
    expect(s).toMatchObject({ phase: 'year', season: 3 });
    s = apply(s, { type: 'next' });
    expect(s.season).toBe(4);
  });
});

describe('replay', () => {
  it('rebuilds any reign from its seed and actions', () => {
    for (const seed of [1, 7, 21]) {
      const s = play(seed, weigh, sensible);
      expect(replay(seed, s.log)).toEqual(s);
    }
  });

  it('keeps every advisor and option in play over many reigns', () => {
    const chosen = new Set<string>();
    const heard = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      for (const d of play(seed, weigh).decisions) {
        chosen.add(d.event);
        for (const h of d.heard) heard.add(h.who);
      }
    }
    expect(chosen.size).toBe(EVENTS.length);
    expect([...heard].sort()).toEqual([...ADVISOR_IDS].sort());
  });
});
