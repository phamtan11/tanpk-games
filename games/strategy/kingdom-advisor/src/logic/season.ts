/**
 * The season's policy and what the end of a season does: taxes, trade and the army's pay, the
 * harvest, the threats, and stability. docs/kingdom-advisor-concept.md, "Seasons, years and
 * reigns". Numbers are tuned by the balance test.
 */
import { NEIGHBOURS } from '../content/index.ts';
import {
  NEIGHBOUR_IDS,
  SEASON_NAMES,
  THREAT_IDS,
  type Effects,
  type NeighbourId,
  type SeasonName,
} from '../content/types.ts';
import { applyEffects, clamp, need, threatTargets, type Kingdom } from './kingdom.ts';

export const TAXES = ['low', 'fair', 'high'] as const;
export type Tax = (typeof TAXES)[number];
export const ARMY_LEVELS = ['cut', 'hold', 'raise'] as const;
export type ArmyLevel = (typeof ARMY_LEVELS)[number];

export interface Policy {
  readonly tax: Tax;
  readonly army: ArmyLevel;
  readonly trade: Readonly<Record<NeighbourId, boolean>>;
}

/** Each tax rate: gold a season, and its effect on happiness. */
export const TAX_RATES: Record<Tax, { gold: number; happiness: number }> = {
  low: { gold: 200, happiness: 3 },
  fair: { gold: 260, happiness: 0 },
  high: { gold: 340, happiness: -6 },
};
/** High taxes on an unhappy people cost stability too. */
export const HIGH_TAX_UNHAPPY = { below: 50, stability: -3 };

/** The army's pay a season, and the soldiers it gains or loses, two seasons later. */
export const ARMY_PAY: Record<ArmyLevel, { gold: number; military: number }> = {
  cut: { gold: -200, military: -4 },
  hold: { gold: -300, military: 0 },
  raise: { gold: -400, military: 6 },
};
export const ARMY_DELAY = 2;

export const COURT = -140;
export const MARKETS = 60;
/** Months of food eaten in a season. */
export const EATEN = 3;
/** Months of food the harvest brings, by season, before the season's luck (−1 to +1). */
export const HARVEST: Record<SeasonName, number> = { spring: 2, summer: 3, autumn: 6, winter: 1 };

export const seasonName = (season: number): SeasonName => SEASON_NAMES[season % 4]!;
export const yearOf = (season: number) => Math.floor(season / 4) + 1;

/** Trade income from a neighbour this season: full at Friendly or better, half below. */
export function tradeIncome(kingdom: Kingdom, id: NeighbourId): number {
  if (!kingdom.trade[id]) return 0;
  const income = NEIGHBOURS.find((n) => n.id === id)!.tradeIncome;
  return kingdom.relations[id] >= 50 ? income : income / 2;
}

/** A neighbour agrees to open trade at Friendly or better. */
export const willTrade = (kingdom: Kingdom, id: NeighbourId) => kingdom.relations[id] >= 50;
/** Closing trade costs this much of the neighbour's goodwill. */
export const CLOSE_TRADE = -8;
/** Open trade warms a relation by this much a season. */
export const TRADE_WARMTH = 2;

/** The policy's trade, applied: opening needs the neighbour's agreement. */
export function tradeChanges(kingdom: Kingdom, policy: Policy) {
  const opened: NeighbourId[] = [];
  const refused: NeighbourId[] = [];
  const closed: NeighbourId[] = [];
  for (const id of NEIGHBOUR_IDS) {
    const want = policy.trade[id];
    if (want === kingdom.trade[id]) continue;
    if (!want) closed.push(id);
    else if (willTrade(kingdom, id)) opened.push(id);
    else refused.push(id);
  }
  return { opened, refused, closed };
}

export interface Ledger {
  readonly tax: number;
  readonly trade: Readonly<Record<NeighbourId, number>>;
  readonly markets: number;
  readonly army: number;
  readonly court: number;
  /** Gold the season's income and spending add up to. */
  readonly total: number;
  readonly harvest: number;
  readonly eaten: number;
}

/** The season's income and spending under a policy, before luck, threats and decrees. */
export function ledger(kingdom: Kingdom, policy: Policy, season: number): Ledger {
  const changes = tradeChanges(kingdom, policy);
  const traded = applyEffects(kingdom, {
    trade: Object.fromEntries([
      ...changes.opened.map((id) => [id, true]),
      ...changes.closed.map((id) => [id, false]),
    ]),
  });
  const trade = Object.fromEntries(
    NEIGHBOUR_IDS.map((id) => [id, tradeIncome(traded, id)]),
  ) as Record<NeighbourId, number>;
  const tax = TAX_RATES[policy.tax].gold;
  const army = ARMY_PAY[policy.army].gold;
  const total = tax + Object.values(trade).reduce((a, b) => a + b, 0) + MARKETS + army + COURT;
  return {
    tax,
    trade,
    markets: MARKETS,
    army,
    court: COURT,
    total,
    harvest: HARVEST[seasonName(season)],
    eaten: -EATEN,
  };
}

/** What the threats cost when the army is too small for them. */
export function raidDamage(kingdom: Kingdom): Effects {
  const short = need(kingdom) - kingdom.measures.military;
  if (short <= 0) return {};
  return { gold: -Math.round(short / 2) * 10, happiness: -Math.ceil(short / 6) };
}

export interface Pressure {
  readonly reason: 'food' | 'gold' | 'army' | 'happiness';
  readonly change: number;
}

/** How each measure pulls on stability at the end of a season. */
export function pressures(kingdom: Kingdom): Pressure[] {
  const { food, gold, military, happiness } = kingdom.measures;
  const short = need(kingdom) - military;
  return [
    { reason: 'food' as const, change: food >= 3 ? 0 : food >= 1 ? -2 : -8 },
    { reason: 'gold' as const, change: gold < 0 ? -6 : 0 },
    { reason: 'army' as const, change: short <= 0 ? 0 : -Math.min(8, Math.ceil(short / 5)) },
    {
      reason: 'happiness' as const,
      change: happiness >= 65 ? 2 : happiness >= 50 ? 1 : happiness >= 35 ? -2 : -6,
    },
  ].filter((p) => p.change !== 0);
}

/** Each threat moves a level toward where the relations put it. */
export function driftThreats(kingdom: Kingdom): Kingdom {
  const targets = threatTargets(kingdom);
  const threats = Object.fromEntries(
    THREAT_IDS.map((id) => {
      const now = kingdom.threats[id];
      const step = Math.sign(targets[id] - now);
      return [id, clamp(now + step, 0, 5)];
    }),
  ) as Kingdom['threats'];
  return { ...kingdom, threats };
}
