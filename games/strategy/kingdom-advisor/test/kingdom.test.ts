import { describe, expect, it } from 'vitest';
import {
  applyEffects,
  clamp,
  holds,
  need,
  relationWord,
  stabilityWord,
  START,
  threatTargets,
  threatWord,
  type Kingdom,
} from '../src/logic/kingdom.ts';
import {
  driftThreats,
  ledger,
  pressures,
  raidDamage,
  seasonName,
  tradeChanges,
  tradeIncome,
  willTrade,
  yearOf,
  type Policy,
} from '../src/logic/season.ts';

const with_ = (
  changes: Partial<Kingdom>,
  measures: Partial<Kingdom['measures']> = {},
): Kingdom => ({
  ...START,
  ...changes,
  measures: { ...START.measures, ...measures },
});
const policy = (changes: Partial<Policy> = {}): Policy => ({
  tax: 'fair',
  army: 'hold',
  trade: { ...START.trade },
  ...changes,
});

describe('the kingdom', () => {
  it('starts as the concept describes', () => {
    expect(START.measures).toEqual({
      gold: 1200,
      food: 6,
      military: 48,
      happiness: 57,
      stability: 61,
    });
    expect(START.relations).toEqual({ sael: 80, kerrowan: 60, dunmarch: 30 });
    expect(START.trade).toEqual({ sael: true, kerrowan: false, dunmarch: false });
    expect(START.threats).toEqual({ raids: 3, pirates: 2, border: 1 });
  });

  it('applies effects, keeping every measure in its range', () => {
    expect(applyEffects(START, undefined)).toBe(START);
    const k = applyEffects(START, {
      gold: -2000,
      food: -9,
      military: 80,
      happiness: -90,
      stability: 5,
      relations: { sael: 40, dunmarch: -50 },
      threats: { raids: 4, pirates: -3 },
      trade: { kerrowan: true },
      set: ['loan', 'loan'],
    });
    expect(k.measures).toEqual({ gold: -800, food: 0, military: 100, happiness: 0, stability: 66 });
    expect(k.relations).toEqual({ sael: 100, kerrowan: 60, dunmarch: 0 });
    expect(k.threats).toEqual({ raids: 5, pirates: 0, border: 1 });
    expect(k.trade).toEqual({ sael: true, kerrowan: true, dunmarch: false });
    expect(k.flags).toEqual(['loan']);
    expect(applyEffects(k, { set: ['loan', 'fort'] }).flags).toEqual(['loan', 'fort']);
  });

  it('names relations, stability and threats', () => {
    expect([0, 24, 25, 49, 50, 74, 75, 100].map(relationWord)).toEqual([
      'Hostile',
      'Hostile',
      'Wary',
      'Wary',
      'Friendly',
      'Friendly',
      'Allied',
      'Allied',
    ]);
    expect([0, 14, 15, 39, 40, 64, 65].map(stabilityWord)).toEqual([
      'revolt',
      'revolt',
      'unrest',
      'unrest',
      'uneasy',
      'uneasy',
      'steady',
    ]);
    expect([-1, 0, 3, 5, 9].map(threatWord)).toEqual(['Gone', 'Gone', 'Raids', 'War', 'War']);
    expect(clamp(5, 0, 3)).toBe(3);
  });

  it('needs 18 soldiers for each level of the worst threat', () => {
    expect(need(START)).toBe(54);
    expect(need(with_({ threats: { raids: 0, pirates: 0, border: 0 } }))).toBe(0);
  });

  it('drifts threats toward where relations put them', () => {
    expect(threatTargets(START)).toEqual({ raids: 3, pirates: 1, border: 1 });
    const cold = with_({
      relations: { sael: 40, kerrowan: 10, dunmarch: 80 },
      trade: { sael: true, kerrowan: false, dunmarch: false },
    });
    expect(threatTargets(cold)).toEqual({ raids: 0, pirates: 3, border: 4 });
    expect(driftThreats(cold).threats).toEqual({ raids: 2, pirates: 3, border: 2 });
    expect(driftThreats(START).threats).toEqual({ raids: 3, pirates: 1, border: 1 });
  });

  it('checks an event condition: everything it lists must hold', () => {
    expect(holds(START, undefined)).toBe(true);
    expect(holds(START, {})).toBe(true);
    const k = with_({ flags: ['loan'] });
    expect(holds(k, { flag: 'loan' })).toBe(true);
    expect(holds(k, { flag: 'fort' })).toBe(false);
    expect(holds(k, { notFlag: 'loan' })).toBe(false);
    expect(holds(k, { tradeOpen: 'sael', tradeClosed: 'dunmarch' })).toBe(true);
    expect(holds(k, { tradeOpen: 'kerrowan' })).toBe(false);
    expect(holds(k, { tradeClosed: 'sael' })).toBe(false);
    expect(holds(k, { relationAtLeast: ['sael', 80] })).toBe(true);
    expect(holds(k, { relationAtLeast: ['sael', 81] })).toBe(false);
    expect(holds(k, { relationBelow: ['dunmarch', 31] })).toBe(true);
    expect(holds(k, { relationBelow: ['dunmarch', 30] })).toBe(false);
    expect(holds(k, { threatAtLeast: ['raids', 3] })).toBe(true);
    expect(holds(k, { threatAtLeast: ['raids', 3], flag: 'fort' })).toBe(false);
  });
});

describe('a season', () => {
  it('names seasons and years', () => {
    expect([0, 1, 2, 3, 4, 11].map(seasonName)).toEqual([
      'spring',
      'summer',
      'autumn',
      'winter',
      'spring',
      'winter',
    ]);
    expect([0, 3, 4, 11].map(yearOf)).toEqual([1, 1, 2, 3]);
  });

  it('pays trade income in full at Friendly, half below, and none while closed', () => {
    expect(tradeIncome(START, 'sael')).toBe(120);
    expect(tradeIncome(START, 'kerrowan')).toBe(0);
    const open = with_({ trade: { sael: true, kerrowan: true, dunmarch: true } });
    expect(tradeIncome(open, 'kerrowan')).toBe(60);
    expect(tradeIncome(open, 'dunmarch')).toBe(40);
    expect(willTrade(START, 'kerrowan')).toBe(true);
    expect(willTrade(START, 'dunmarch')).toBe(false);
  });

  it('opens trade only with a neighbour who agrees', () => {
    const changes = tradeChanges(
      START,
      policy({ trade: { sael: false, kerrowan: true, dunmarch: true } }),
    );
    expect(changes).toEqual({ opened: ['kerrowan'], refused: ['dunmarch'], closed: ['sael'] });
    expect(tradeChanges(START, policy())).toEqual({ opened: [], refused: [], closed: [] });
  });

  it('adds up the ledger', () => {
    const book = ledger(
      START,
      policy({ tax: 'high', army: 'raise', trade: { sael: true, kerrowan: true, dunmarch: true } }),
      2,
    );
    expect(book).toEqual({
      tax: 340,
      trade: { sael: 120, kerrowan: 60, dunmarch: 0 },
      markets: 60,
      army: -400,
      court: -140,
      total: 40,
      harvest: 6,
      eaten: -3,
    });
    expect(
      ledger(
        START,
        policy({
          tax: 'low',
          army: 'cut',
          trade: { sael: false, kerrowan: false, dunmarch: false },
        }),
        0,
      ).total,
    ).toBe(-80);
  });

  it('costs gold and happiness when the army is too small for the threats', () => {
    expect(raidDamage(with_({}, { military: 60 }))).toEqual({});
    expect(raidDamage(with_({}, { military: 30 }))).toEqual({ gold: -120, happiness: -4 });
  });

  it('pulls stability by food, gold, the army and happiness', () => {
    expect(pressures(with_({}, { military: 60, happiness: 57 }))).toEqual([
      { reason: 'happiness', change: 1 },
    ]);
    expect(pressures(with_({}, { food: 1, gold: -1, military: 10, happiness: 30 }))).toEqual([
      { reason: 'food', change: -2 },
      { reason: 'gold', change: -6 },
      { reason: 'army', change: -8 },
      { reason: 'happiness', change: -6 },
    ]);
    expect(pressures(with_({}, { food: 0, military: 50, happiness: 40 }))).toEqual([
      { reason: 'food', change: -8 },
      { reason: 'army', change: -1 },
      { reason: 'happiness', change: -2 },
    ]);
    expect(pressures(with_({}, { military: 60, happiness: 70 }))).toEqual([
      { reason: 'happiness', change: 2 },
    ]);
  });
});
