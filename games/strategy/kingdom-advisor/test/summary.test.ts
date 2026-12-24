import { describe, expect, it } from 'vitest';
import { TITLES } from '../src/content/index.ts';
import type { TitleId } from '../src/content/types.ts';
import { apply, current, start, type Decision, type ReignState } from '../src/logic/reign.ts';
import {
  advisorTallies,
  completed,
  EARNED,
  followed,
  heldOf,
  heldUpShare,
  mainPrinciple,
  records,
  resolved,
  shelfSummary,
  title,
  yearSummary,
} from '../src/logic/summary.ts';
import {
  generous,
  martial,
  oracle,
  play,
  randomStrategy,
  sensible,
  thrifty,
  weigh,
} from './simulate.ts';

const decision = (changes: Partial<Decision>): Decision => ({
  season: 0,
  event: 'granaries',
  option: 'now',
  heard: [],
  ...changes,
});

/** A finished reign with some of its end state changed. */
function ended(
  changes: Partial<ReignState> = {},
  measures: Partial<ReignState['kingdom']['measures']> = {},
) {
  const s = play(9, weigh);
  return {
    ...s,
    ...changes,
    kingdom: { ...s.kingdom, ...changes.kingdom, measures: { ...s.kingdom.measures, ...measures } },
  };
}

describe("the Chronicle's tallies", () => {
  const decisions: Decision[] = [
    decision({
      heard: [
        { who: 'tomas', believes: true, backs: 'now', says: '' },
        { who: 'odran', believes: true, backs: 'wait', says: '' },
        { who: 'wren', believes: false, backs: 'wait', says: '' },
      ],
      fact: true,
      verdicts: { tomas: 'right', odran: 'wrong', wren: 'wrong' },
      chosen: 'right',
    }),
    decision({
      season: 1,
      event: 'loan',
      option: 'keep',
      heard: [
        { who: 'odran', believes: true, backs: 'keep', says: '' },
        { who: 'ilse', believes: true, backs: 'road', says: '' },
      ],
      fact: false,
      verdicts: { odran: 'mixed', ilse: 'wrong' },
      chosen: 'mixed',
    }),
    decision({
      season: 4,
      event: 'mine',
      option: 'dig',
      heard: [{ who: 'brenna', believes: true, backs: 'dig', says: '' }],
    }),
  ];

  it("counts each advisor's advice that held up", () => {
    const t = advisorTallies(decisions);
    expect(t.tomas).toEqual({ right: 1, mixed: 0, wrong: 0 });
    expect(t.odran).toEqual({ right: 0, mixed: 1, wrong: 1 });
    expect(heldOf(t.odran)).toBe(2);
    expect(t.brenna).toEqual({ right: 0, mixed: 0, wrong: 0 });
  });

  it('counts the advice the player followed', () => {
    const f = followed(decisions);
    expect(f.heard).toBe(6);
    expect(f.tally).toEqual({ right: 1, mixed: 1, wrong: 0 });
    expect(f.byAdvisor).toMatchObject({ tomas: 1, odran: 1, brenna: 1, wren: 0, ilse: 0 });
  });

  it("keeps each advisor's record by domain", () => {
    const r = records(decisions);
    expect(r.odran).toEqual({ food: { right: 0, of: 1 }, gold: { right: 0, of: 1 } });
    expect(r.tomas).toEqual({ food: { right: 1, of: 1 } });
    expect(r.brenna).toEqual({});
  });

  it('names the principle behind most decisions, the first if tied', () => {
    expect(mainPrinciple([])).toBeNull();
    expect(mainPrinciple(decisions.slice(0, 1))).toBe('gain');
    expect(mainPrinciple(decisions)).toBe('gain');
  });

  it('sums up a year from its resolved decisions', () => {
    const s = play(4, weigh);
    const y = yearSummary(s, 1);
    expect(y.year).toBe(1);
    expect(y.decisions.every((d) => d.season < 4 && d.fact !== undefined)).toBe(true);
    expect(y.decisions[0]?.event).toBe('granaries');
    expect(y.principle).not.toBeNull();
    expect(typeof y.lesson).toBe('string');
    const empty = yearSummary(start(4), 1);
    expect(empty).toMatchObject({ decisions: [], principle: null, lesson: null });
  });

  it("measures the share of followed advice that held up, once it's known", () => {
    const s = start(1);
    expect(heldUpShare(s)).toBe(0);
    expect(
      resolved(apply(s, { type: 'decide', option: current(s)!.event.options[0]!.id })),
    ).toEqual([]);
    const share = heldUpShare(play(1, oracle));
    expect(share).toBeGreaterThan(0.9);
  });
});

describe('titles', () => {
  it('names a reign that ended early by how it ended', () => {
    expect(title(ended({ end: 'revolt' })).id).toBe('overthrown');
    expect(title(ended({ end: 'bankrupt' })).id).toBe('bankrupt');
  });

  it('takes the first title in the list that fits', () => {
    const cases: [TitleId, ReturnType<typeof ended>][] = [
      ['golden', ended({}, { gold: 2600, happiness: 90 })],
      ['beloved', ended({}, { gold: 100, happiness: 70, military: 90 })],
      ['iron', ended({}, { gold: 100, happiness: 50, military: 80 })],
      [
        'peacemaker',
        ended(
          {
            kingdom: {
              ...ended().kingdom,
              relations: { sael: 50, kerrowan: 60, dunmarch: 55 },
              threats: { raids: 1, pirates: 3, border: 0 },
            },
          },
          { gold: 100, happiness: 50, military: 50 },
        ),
      ],
      [
        'steady',
        ended({ decisions: [] }, { gold: 100, happiness: 50, military: 50, stability: 50 }),
      ],
      [
        'lucky',
        ended({ decisions: [] }, { gold: 100, happiness: 50, military: 50, stability: 49 }),
      ],
    ];
    for (const [id, state] of cases) {
      const s =
        id === 'peacemaker'
          ? state
          : {
              ...state,
              kingdom: { ...state.kingdom, relations: { sael: 10, kerrowan: 60, dunmarch: 55 } },
            };
      expect(title(s).id, id).toBe(id);
      expect(EARNED[id](s)).toBe(true);
    }
    expect(TITLES.map((t) => t.id)).toEqual(Object.keys(EARNED));
  });

  it('calls a reign prudent when the advice it followed mostly held up, and it ended stable', () => {
    const s = play(2, oracle);
    const calm = {
      ...s,
      kingdom: { ...s.kingdom, relations: { sael: 10, kerrowan: 10, dunmarch: 10 } },
    };
    const plain = {
      ...calm,
      kingdom: {
        ...calm.kingdom,
        measures: { gold: 100, food: 5, military: 50, happiness: 50, stability: 55 },
      },
    };
    expect(title(plain).id).toBe('prudent');
    const shaky = {
      ...plain,
      kingdom: { ...plain.kingdom, measures: { ...plain.kingdom.measures, stability: 54 } },
    };
    expect(title(shaky).id).toBe('steady');
  });

  it('can all be earned by some way of playing', () => {
    const earned = new Set<TitleId>();
    for (const strategy of [weigh, randomStrategy]) {
      for (const style of [sensible, generous, thrifty, martial]) {
        for (let seed = 1; seed <= 150; seed++) earned.add(title(play(seed, strategy, style)).id);
      }
    }
    expect([...earned].sort()).toEqual(TITLES.map((t) => t.id).sort());
  });
});

describe('the shelf', () => {
  it('shows where a reign stands, or how it ended', () => {
    expect(shelfSummary(start(1))).toBe('Year 1, spring, stability 61');
    const s = play(9, weigh);
    expect(shelfSummary(s)).toBe(`12 seasons, ${title(s).name}`);
    expect(completed(s)).toBe(true);
    const short = { ...s, end: 'revolt' as const, seasons: s.seasons.slice(0, 1) };
    expect(shelfSummary(short)).toBe('1 season, the Overthrown');
    expect(completed(short)).toBe(false);
  });
});
