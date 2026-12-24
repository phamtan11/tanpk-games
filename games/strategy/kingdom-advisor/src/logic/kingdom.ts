/**
 * The kingdom's state between decisions: the measures, the neighbours and the threats, and how
 * an event's effects change them. docs/kingdom-advisor-concept.md, "The kingdom".
 */
import { NEIGHBOURS } from '../content/index.ts';
import {
  NEIGHBOUR_IDS,
  THREAT_IDS,
  type Condition,
  type Effects,
  type Flag,
  type Measures,
  type NeighbourId,
  type ThreatId,
} from '../content/types.ts';

export interface Kingdom {
  readonly measures: Measures;
  /** 0 to 100: Hostile under 25, Wary under 50, Friendly under 75, then Allied. */
  readonly relations: Readonly<Record<NeighbourId, number>>;
  readonly trade: Readonly<Record<NeighbourId, boolean>>;
  /** 0 to 5 each. */
  readonly threats: Readonly<Record<ThreatId, number>>;
  readonly flags: readonly Flag[];
}

const byNeighbour = <T>(value: (id: NeighbourId) => T) =>
  Object.fromEntries(NEIGHBOUR_IDS.map((id) => [id, value(id)])) as Record<NeighbourId, T>;
const neighbour = (id: NeighbourId) => NEIGHBOURS.find((n) => n.id === id)!;

export const START: Kingdom = {
  measures: { gold: 1200, food: 6, military: 48, happiness: 57, stability: 61 },
  relations: byNeighbour((id) => neighbour(id).relation),
  trade: byNeighbour((id) => neighbour(id).trade),
  threats: { raids: 3, pirates: 2, border: 1 },
  flags: [],
};

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** The kingdom after an event's effects. Measures and relations are kept in their ranges. */
export function applyEffects(kingdom: Kingdom, effects: Effects | undefined): Kingdom {
  if (!effects) return kingdom;
  const m = kingdom.measures;
  const measures: Measures = {
    gold: m.gold + (effects.gold ?? 0),
    food: Math.max(0, m.food + (effects.food ?? 0)),
    military: clamp(m.military + (effects.military ?? 0), 0, 100),
    happiness: clamp(m.happiness + (effects.happiness ?? 0), 0, 100),
    stability: clamp(m.stability + (effects.stability ?? 0), 0, 100),
  };
  const relations = byNeighbour((id) =>
    clamp(kingdom.relations[id] + (effects.relations?.[id] ?? 0), 0, 100),
  );
  const trade = byNeighbour((id) => effects.trade?.[id] ?? kingdom.trade[id]);
  const threats = Object.fromEntries(
    THREAT_IDS.map((id) => [id, clamp(kingdom.threats[id] + (effects.threats?.[id] ?? 0), 0, 5)]),
  ) as Record<ThreatId, number>;
  const flags = [...new Set([...kingdom.flags, ...(effects.set ?? [])])];
  return { measures, relations, trade, threats, flags };
}

export const RELATION_WORDS = ['Hostile', 'Wary', 'Friendly', 'Allied'] as const;
export type Relation = (typeof RELATION_WORDS)[number];
export const relationWord = (value: number): Relation =>
  RELATION_WORDS[Math.min(3, Math.floor(value / 25))]!;

export const STABILITY_WORDS = ['revolt', 'unrest', 'uneasy', 'steady'] as const;
export type StabilityWord = (typeof STABILITY_WORDS)[number];
/** Revolt under 15, unrest under 40, uneasy under 65, then steady. */
export const stabilityWord = (value: number): StabilityWord =>
  value < 15 ? 'revolt' : value < 40 ? 'unrest' : value < 65 ? 'uneasy' : 'steady';

export const THREAT_WORDS = ['Gone', 'Quiet', 'Watchful', 'Raids', 'Danger', 'War'] as const;
export const threatWord = (level: number) => THREAT_WORDS[clamp(level, 0, 5)]!;

/** Soldiers needed to hold off the worst threat. */
export const SOLDIERS_PER_LEVEL = 18;
export const need = (kingdom: Kingdom) =>
  SOLDIERS_PER_LEVEL * Math.max(...THREAT_IDS.map((id) => kingdom.threats[id]));

/** Where each threat drifts, a level a season, unless decisions push it. */
export function threatTargets(kingdom: Kingdom): Record<ThreatId, number> {
  const fromRelation = (value: number, steps: readonly number[]) =>
    steps[Math.min(3, Math.floor(value / 25))]!;
  const r = kingdom.relations;
  return {
    raids: fromRelation(r.dunmarch, [4, 3, 1, 0]),
    pirates: kingdom.trade.sael && r.sael >= 50 ? 1 : 3,
    border: fromRelation(r.kerrowan, [4, 2, 1, 0]),
  };
}

/** Whether an event's condition holds. Everything it lists must. */
export function holds(kingdom: Kingdom, when: Condition | undefined): boolean {
  if (!when) return true;
  const checks = [
    !when.flag || kingdom.flags.includes(when.flag),
    !when.notFlag || !kingdom.flags.includes(when.notFlag),
    !when.tradeOpen || kingdom.trade[when.tradeOpen],
    !when.tradeClosed || !kingdom.trade[when.tradeClosed],
    !when.relationAtLeast || kingdom.relations[when.relationAtLeast[0]] >= when.relationAtLeast[1],
    !when.relationBelow || kingdom.relations[when.relationBelow[0]] < when.relationBelow[1],
    !when.threatAtLeast || kingdom.threats[when.threatAtLeast[0]] >= when.threatAtLeast[1],
  ];
  return checks.every(Boolean);
}
