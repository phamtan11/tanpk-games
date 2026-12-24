import { describe, expect, it } from 'vitest';
import { EVENTS } from '../src/content/index.ts';
import type { Option } from '../src/content/types.ts';
import { START, type Kingdom } from '../src/logic/kingdom.ts';
import {
  advisor,
  amount,
  armyNeed,
  backers,
  capital,
  councilRecord,
  decreeOf,
  effectChips,
  entry,
  fmt,
  followedView,
  harvestRange,
  heldUp,
  lastSeason,
  list,
  measureText,
  neighbour,
  neighbours,
  optionChips,
  plural,
  policyLines,
  principleName,
  realmSummary,
  recordLine,
  regions,
  relationTrend,
  seasonLabel,
  seasonPages,
  signed,
  stillToCome,
  threats,
  uncertainChips,
  whenText,
  yearLines,
} from '../src/logic/present.ts';
import { apply, current, draftPolicy, replay, start, type ReignState } from '../src/logic/reign.ts';
import { generous, martial, play, randomStrategy, thrifty, weigh } from './simulate.ts';

const kingdom = (
  changes: Partial<Omit<Kingdom, 'measures'>> & { measures?: Partial<Kingdom['measures']> },
): Kingdom => ({
  ...START,
  ...changes,
  measures: { ...START.measures, ...changes.measures },
});

/** The first council decided with each matter's first option, then the season ended. */
function firstSeason(seed = 4): ReignState {
  let s = start(seed);
  while (s.phase === 'council')
    s = apply(s, { type: 'decide', option: current(s)!.event.options[0]!.id });
  return apply(s, { type: 'end', policy: { ...draftPolicy(s), tax: 'low', army: 'raise' } });
}

/** Every state a reign passed through. */
const states = (end: ReignState) =>
  Array.from({ length: end.log.length + 1 }, (_, i) => replay(end.seed, end.log.slice(0, i)));

describe('words and numbers', () => {
  it('writes numbers with separators and a true minus sign', () => {
    expect(fmt(-1240)).toBe('1,240');
    expect(signed(120)).toBe('+120');
    expect(signed(-80)).toBe('−80');
    expect(signed(0)).toBe('0');
    expect(amount(-460)).toBe('−460');
    expect(amount(1200)).toBe('1,200');
  });

  it('joins lists and counts things', () => {
    expect(list([])).toBe('');
    expect(list(['Tomas'])).toBe('Tomas');
    expect(list(['Tomas', 'Odran'])).toBe('Tomas and Odran');
    expect(list(['Tomas', 'Odran', 'Wren'])).toBe('Tomas, Odran and Wren');
    expect(plural(1, 'month')).toBe('1 month');
    expect(plural(3, 'month')).toBe('3 months');
    expect(capital('spring')).toBe('Spring');
    expect(seasonLabel(6)).toBe('Autumn, year 2');
  });

  it('names measures, advisors, neighbours and principles', () => {
    expect(measureText('food', 1)).toBe('+1 month food');
    expect(measureText('food', -3)).toBe('−3 months food');
    expect(measureText('gold', -240)).toBe('−240 gold');
    expect(whenText(1)).toBe('next season');
    expect(whenText(2)).toBe('in 2 seasons');
    expect(advisor('ancel').name).toBe('Mother Ancel');
    expect(neighbour('sael').name).toBe('Sael');
    expect(principleName('gain')).toBe('Ask what the advisor gains');
  });
});

describe('effects as signs', () => {
  it('shows gains as up and losses as down, and a rising threat as bad news', () => {
    const chips = effectChips(
      {
        gold: 120,
        food: -1,
        relations: { sael: 5, dunmarch: -4 },
        threats: { raids: 1, pirates: -1 },
        trade: { kerrowan: true, dunmarch: false },
      },
      'in 2 seasons',
    );
    expect(chips.map((c) => [c.tone, c.text])).toEqual([
      ['up', '+120 gold'],
      ['down', '−1 month food'],
      ['up', '+5 Sael'],
      ['down', '−4 Dunmarch'],
      ['down', '+1 raids'],
      ['up', '−1 pirates'],
      ['up', 'Trade with Kerrowan opens'],
      ['down', 'Trade with Dunmarch closes'],
    ]);
    expect(chips.every((c) => c.when === 'in 2 seasons')).toBe(true);
    expect(effectChips(undefined)).toEqual([]);
    expect(effectChips({ gold: 10 })[0]).not.toHaveProperty('when');
  });

  it('marks what depends on the hidden fact with a question mark, once each', () => {
    const option: Option = {
      id: 'x',
      label: 'X',
      decree: 'x',
      now: { gold: -100 },
      ifTrue: { food: 2, relations: { sael: 3 }, threats: { border: 1 } },
      ifFalse: { food: -1, trade: { sael: false } },
      later: { in: 2, effects: { military: 6 } },
      outcome: ['a', 'b'],
    };
    expect(uncertainChips(option).map((c) => c.text)).toEqual(['? food', '? Sael', '? the border']);
    expect(optionChips(option).map((c) => c.text)).toEqual([
      '−100 gold',
      '? food',
      '? Sael',
      '? the border',
      '+6 military',
    ]);
    expect(optionChips(option).at(-1)?.when).toBe('in 2 seasons');
  });

  it('lists who backs an option, in the order they spoke', () => {
    const heard = [
      { who: 'tomas' as const, backs: 'a' },
      { who: 'odran' as const, backs: 'b' },
      { who: 'wren' as const, backs: 'a' },
    ];
    expect(backers(heard, 'a')).toEqual(['tomas', 'wren']);
    expect(backers(heard, 'c')).toEqual([]);
  });
});

describe('the realm', () => {
  it('reads each region from the measures and threats', () => {
    expect(realmSummary(START)).toBe('Five regions: one raided.');
    const calm = kingdom({ threats: { raids: 1, pirates: 1, border: 0 } });
    expect(realmSummary(calm)).toBe('Five regions, all at peace.');
    const bad = kingdom({
      measures: { food: 0, happiness: 30 },
      threats: { raids: 2, pirates: 4, border: 0 },
      trade: { sael: false, kerrowan: false, dunmarch: false },
    });
    const byId = Object.fromEntries(regions(bad).map((r) => [r.id, r]));
    expect(byId.fenlands?.state).toBe('Starving');
    expect(byId.northmarch?.state).toBe('Watchful');
    expect(byId.crownvale?.state).toBe('Restless');
    expect(byId.riverholds?.state).toBe('Quiet');
    expect(byId.saltmere?.state).toBe('Pirates');
    expect(realmSummary(bad)).toBe('Five regions: one starving, one restless and one pirates.');
    const uneasy = kingdom({ measures: { food: 2, stability: 30 } });
    expect(regions(uneasy).map((r) => r.state)).toEqual([
      'Hungry',
      'Raided',
      'Uneasy',
      'Prospering',
      'Calm',
    ]);
    expect(
      regions(kingdom({ trade: { sael: false, kerrowan: true, dunmarch: false } }))[4]?.text,
    ).toBe('The port is quiet.');
  });

  it('shows the threats, their trend, and the army they need', () => {
    const list = threats(START);
    expect(list.map((t) => [t.id, t.level, t.word])).toEqual([
      ['raids', 3, 'Raids'],
      ['pirates', 2, 'Watchful'],
      ['border', 1, 'Quiet'],
    ]);
    expect(list.map((t) => t.trend)).toEqual(['steady', 'falling', 'steady']);
    expect(threats(kingdom({ threats: { raids: 0, pirates: 2, border: 1 } }))[0]?.trend).toBe(
      'rising',
    );
    expect(armyNeed(START)).toEqual({ need: 54, short: 6, worst: 'raids' });
    expect(armyNeed(kingdom({ measures: { military: 70 } })).short).toBe(0);
  });

  it('follows the neighbours from season to season', () => {
    const s0 = start(4);
    expect(neighbours(s0).map((n) => [n.relation, n.trend, n.history.length])).toEqual([
      ['Allied', 'steady', 0],
      ['Friendly', 'steady', 0],
      ['Wary', 'steady', 0],
    ]);
    expect(neighbours(s0)[0]?.trade).toBe('Trade open: +120 gold a season');
    expect(neighbours(s0)[1]?.trade).toBe('No trade agreement');
    expect(neighbours(s0)[0]?.inForce).toEqual(['River trade: +120 gold a season']);
    const s = play(5, weigh);
    for (const n of neighbours(s)) {
      expect(n.history.length).toBe(4);
      expect(n.history.at(-1)?.now).toBe(true);
      expect(['rising', 'falling', 'steady']).toContain(relationTrend(s, n.id));
    }
  });
});

describe('the policy', () => {
  it('gives the harvest range and the policy in a line', () => {
    expect(harvestRange(0)).toEqual([1, 3]);
    expect(harvestRange(3)).toEqual([0, 2]);
    const lines = policyLines(
      { tax: 'high', army: 'raise', trade: { sael: true, kerrowan: true, dunmarch: false } },
      START,
    );
    expect(lines).toEqual({
      taxes: 'high',
      trade: 'Sael and Kerrowan, if it agrees',
      army: 'raised',
    });
    expect(
      policyLines(
        { tax: 'low', army: 'cut', trade: { sael: false, kerrowan: false, dunmarch: false } },
        START,
      ).trade,
    ).toBe('none');
  });
});

describe('the Chronicle', () => {
  it('writes a decree with its advice still to come, then what happened', () => {
    let s = start(4);
    const option = current(s)!.event.options[0]!;
    s = apply(s, { type: 'decide', option: option.id });
    const pending = entry(s.decisions[0]!);
    expect(pending.decree).toBe(`By order of the crown: ${option.decree}.`);
    expect(decreeOf(s.decisions[0]!)).toBe(option.decree);
    expect(pending.advice.every((a) => a.verdict === 'pending')).toBe(true);
    expect(pending.outcome).toBeNull();
    expect(pending.principle).toBeNull();
    expect(seasonPages(s)).toHaveLength(1);
    expect(seasonPages(s)[0]?.now).toBe(true);

    const done = firstSeason();
    const known = entry(done.decisions[0]!);
    expect(known.outcome).toBeTruthy();
    expect(known.reveal).toBeTruthy();
    expect(known.principle).toBeTruthy();
    expect(known.lesson).toBeTruthy();
    expect(known.advice.some((a) => a.followed)).toBe(true);
    expect(known.advice.every((a) => a.verdict !== 'pending')).toBe(true);
    expect(seasonPages(done).map((p) => p.name)).toEqual(['Spring, year 1', 'Summer, year 1']);
  });

  it('says when a decree has effects still to come', () => {
    const later = EVENTS.flatMap((e) => e.options.map((o) => ({ e, o }))).find(({ o }) => o.later);
    expect(later).toBeDefined();
    const text = entry({
      season: 0,
      event: later!.e.id,
      option: later!.o.id,
      heard: [],
    }).later;
    expect(text).toMatch(/(next season|in \d seasons) after the decree\.$/);
  });

  it("keeps the council's record by domain", () => {
    const s = play(6, randomStrategy);
    const record = councilRecord(s);
    expect(record).toHaveLength(6);
    for (const r of record) {
      expect(r.heard).toMatch(/^(Heard .+, followed .+\.|Not yet heard\.)$/);
      for (const line of r.lines) expect(line.text).toMatch(/^Held up about .+: \d+ of \d+$/);
      expect(recordLine(s, r.who)).toMatch(
        /^(Held up \d+ of \d+ times about .+\.|Never spoke this reign\.)$/,
      );
    }
    const mid = start(4);
    const decided = apply(mid, { type: 'decide', option: current(mid)!.event.options[0]!.id });
    expect(councilRecord(decided).some((r) => r.lines.some((l) => l.verdict === 'pending'))).toBe(
      true,
    );
    expect(councilRecord(mid).every((r) => r.heard === 'Not yet heard.')).toBe(true);
  });

  it('ranks whose advice held up, best first', () => {
    const s = play(7, weigh);
    const ranked = heldUp(s.decisions);
    const share = (r: (typeof ranked)[number]) =>
      r.tally.right / (r.tally.right + r.tally.mixed + r.tally.wrong);
    for (let i = 1; i < ranked.length; i++)
      expect(share(ranked[i - 1]!)).toBeGreaterThanOrEqual(share(ranked[i]!));
    expect(ranked.every((r) => ['right', 'mixed', 'wrong'].includes(r.verdict))).toBe(true);
  });
});

describe('what changed, and what is to come', () => {
  it('has nothing to show before the first season ends', () => {
    const s = start(4);
    expect(lastSeason(s)).toEqual([]);
    expect(stillToCome(s)).toEqual([]);
  });

  it("explains the last season's changes, line by line", () => {
    const s = firstSeason();
    const lines = lastSeason(s);
    const whys = lines.map((l) => l.why);
    expect(whys).toContain('Taxes, trade and spending');
    expect(whys).toContain('Low taxes');
    expect(lines.every((l) => l.chip.text && l.why)).toBe(true);
    // The army was raised in the first season: its soldiers come at the end of the next.
    expect(
      stillToCome(s).some((l) => l.why === "The army's pay" && l.chip.when === 'next season'),
    ).toBe(true);
  });

  it('shows what waits on the end of the season', () => {
    const s = start(4);
    const decided = apply(s, { type: 'decide', option: current(s)!.event.options[1]!.id });
    const option = current(s)!.event.options[1]!;
    const unsure = uncertainChips(option).length;
    expect(
      stillToCome(decided).filter((l) => l.chip.when === 'at the end of the season').length,
    ).toBe(unsure);
  });

  it('sums up a year and the advice followed', () => {
    const s = play(8, weigh);
    const year = yearLines(s, 1);
    expect(year.map((l) => l.season)).toEqual(['Spring', 'Summer', 'Autumn', 'Winter']);
    expect(year.every((l) => l.text.endsWith('.'))).toBe(true);
    expect(yearLines(start(4), 2)).toEqual([]);
    const f = followedView(s);
    expect(f.followed).toBe(f.tally.right + f.tally.mixed + f.tally.wrong);
    expect(f.byAdvisor.every((r) => r.followed <= r.heard)).toBe(true);
  });
});

describe('every screen, all through a reign', () => {
  it('describes every state of a few reigns without gaps', () => {
    const reigns = [
      play(11, randomStrategy, generous),
      play(12, weigh, thrifty),
      play(13, randomStrategy, martial),
    ];
    const bad = /undefined|NaN|\[object/;
    for (const end of reigns) {
      for (const s of states(end)) {
        const text = JSON.stringify([
          regions(s.kingdom),
          realmSummary(s.kingdom),
          neighbours(s),
          threats(s.kingdom),
          lastSeason(s),
          stillToCome(s),
          seasonPages(s),
          councilRecord(s),
          policyLines(s.policy, s.kingdom),
          yearLines(s, Math.floor(s.season / 4) + 1),
          followedView(s),
        ]);
        expect(text).not.toMatch(bad);
      }
    }
  });
});
