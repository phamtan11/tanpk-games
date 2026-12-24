/**
 * A reign as a pure state machine. A reign is its seed and the list of actions taken: the state
 * is rebuilt by replaying them (`replay`), which is also how a saved reign is restored.
 *
 * Each season: a council of one or two events, then the policy step, then the end of the
 * season. After every fourth season, the end of a year. After twelve, or a revolt or
 * bankruptcy, the reign ends. docs/kingdom-advisor-concept.md.
 */
import { createRng } from '@tanpk-games/platform';
import { ADVISORS, EVENTS } from '../content/index.ts';
import {
  NEIGHBOUR_IDS,
  type AdvisorId,
  type CouncilEvent,
  type Domain,
  type Effects,
  type Measures,
  type NeighbourId,
  type ThreatId,
} from '../content/types.ts';
import { applyEffects, clamp, holds, START, type Kingdom } from './kingdom.ts';
import {
  ARMY_DELAY,
  ARMY_LEVELS,
  ARMY_PAY,
  CLOSE_TRADE,
  driftThreats,
  EATEN,
  HARVEST,
  HIGH_TAX_UNHAPPY,
  ledger,
  pressures,
  raidDamage,
  seasonName,
  TAX_RATES,
  TAXES,
  TRADE_WARMTH,
  tradeChanges,
  type Ledger,
  type Policy,
  type Pressure,
} from './season.ts';
import { verdict, type Verdict } from './verdict.ts';

export const SEASONS = 12;
/** Up to this many seasons have two events: a reign has 12 to 18. */
export const MAX_TWO_EVENT_SEASONS = 6;
/** Each advisor's reliability moves by up to this much, up or down, from reign to reign. */
export const RELIABILITY_SHIFT = 0.1;
/** Food running out costs this much happiness. */
export const HUNGER = -8;
/** Seasons in debt in a row that end the reign. */
export const DEBT_SEASONS = 2;

export type Action =
  | { readonly type: 'decide'; readonly option: string }
  | { readonly type: 'end'; readonly policy: Policy }
  | { readonly type: 'next' };

/** The council, the policy step, the end of a year, and the end of the reign. */
export type Phase = 'council' | 'policy' | 'year' | 'ended';
export type End = 'revolt' | 'bankrupt' | 'complete';

/** One advisor's advice as the player heard it. */
export interface Heard {
  readonly who: AdvisorId;
  /** What they believed about the event's fact. */
  readonly believes: boolean;
  readonly backs: string;
  readonly says: string;
}

export interface Decision {
  readonly season: number;
  readonly event: string;
  readonly option: string;
  readonly heard: readonly Heard[];
  /** Set at the end of the season, when the fact is known. */
  readonly fact?: boolean;
  /** How each advisor's advice turned out. */
  readonly verdicts?: Readonly<Partial<Record<AdvisorId, Verdict>>>;
  /** How the chosen option turned out. */
  readonly chosen?: Verdict;
}

export interface Pending {
  /** The season at whose end it arrives. */
  readonly due: number;
  readonly effects: Effects;
  /** The event whose decree it came from, or the army's pay. */
  readonly from: string | 'army';
}

/** What the end of a season did. */
export interface SeasonRecord {
  readonly season: number;
  readonly policy: Policy;
  readonly ledger: Ledger;
  /** Months of food the harvest actually brought. */
  readonly harvest: number;
  readonly hungry: boolean;
  readonly raid: Effects;
  readonly pressures: readonly Pressure[];
  readonly opened: readonly NeighbourId[];
  readonly refused: readonly NeighbourId[];
  readonly closed: readonly NeighbourId[];
  readonly arrived: readonly Pending[];
  readonly before: Measures;
  readonly after: Measures;
  /** The relations and threats at the end of the season. */
  readonly relations: Readonly<Record<NeighbourId, number>>;
  readonly threats: Readonly<Record<ThreatId, number>>;
}

export type Reliability = Readonly<Record<AdvisorId, Readonly<Record<Domain, number>>>>;

export interface ReignState {
  readonly seed: number;
  readonly log: readonly Action[];
  /** The season being played, from 0 (spring of year 1) to 11. */
  readonly season: number;
  readonly phase: Phase;
  readonly kingdom: Kingdom;
  /** The policy last set, which the next season starts from. */
  readonly policy: Policy;
  /** This season's events, in order. */
  readonly plan: readonly string[];
  /** The next event to decide: an index into `plan`. */
  readonly index: number;
  readonly decisions: readonly Decision[];
  readonly pending: readonly Pending[];
  /** The measures at the start, then at the end of each season. */
  readonly history: readonly Measures[];
  readonly seasons: readonly SeasonRecord[];
  /** Seasons in debt in a row. */
  readonly debt: number;
  readonly end: End | null;
  readonly reliability: Reliability;
  /** Every event's hidden fact, drawn at the start. Shown only once its season ends. */
  readonly facts: Readonly<Record<string, boolean>>;
  /** Events drawn so far. */
  readonly used: readonly string[];
  readonly twoEventSeasons: readonly number[];
}

const eventMap = new Map(EVENTS.map((event) => [event.id, event]));

export function eventById(id: string): CouncilEvent {
  const event = eventMap.get(id);
  if (!event) throw new Error(`Unknown event "${id}"`);
  return event;
}

/** Each advisor's reliability this reign: their character, shifted a little by the seed. */
export function drawReliability(seed: number): Reliability {
  const rng = createRng(`${seed}/reliability`);
  return Object.fromEntries(
    ADVISORS.map((advisor) => {
      const shift = (rng.next() * 2 - 1) * RELIABILITY_SHIFT;
      const table = Object.fromEntries(
        Object.entries(advisor.reliability).map(([domain, p]) => [
          domain,
          clamp(p + shift, 0.3, 0.92),
        ]),
      ) as Record<Domain, number>;
      return [advisor.id, table];
    }),
  ) as Reliability;
}

/** Every event's hidden fact, from its base rate. */
export function drawFacts(seed: number): Record<string, boolean> {
  const rng = createRng(`${seed}/facts`);
  return Object.fromEntries(EVENTS.map((event) => [event.id, rng.next() < event.fact.chance]));
}

/** What an advisor believes about an event's fact: the truth, as often as they're reliable. */
export function believes(state: ReignState, event: CouncilEvent, who: AdvisorId): boolean {
  const fact = state.facts[event.id]!;
  const right = createRng(`${state.seed}/belief/${event.id}/${who}`).next();
  return right < state.reliability[who][event.domain] ? fact : !fact;
}

/** The advice on an event, as the player hears it this reign. */
export function hear(state: ReignState, event: CouncilEvent): Heard[] {
  return event.advice.map((advice) => {
    const belief = believes(state, event, advice.who);
    const pick = belief ? 0 : 1;
    return {
      who: advice.who,
      believes: belief,
      backs: advice.backs[pick]!,
      says: typeof advice.says === 'string' ? advice.says : advice.says[pick]!,
    };
  });
}

/** The event before the council now, with its advice, or null outside the council. */
export function current(state: ReignState): { event: CouncilEvent; heard: Heard[] } | null {
  if (state.phase !== 'council') return null;
  const event = eventById(state.plan[state.index]!);
  return { event, heard: hear(state, event) };
}

/** The policy to start the season's policy step from: the last one, with today's trade. */
export function draftPolicy(state: ReignState): Policy {
  return { ...state.policy, trade: { ...state.kingdom.trade } };
}

function drawPlan(state: ReignState, season: number): string[] {
  if (season === 0) return EVENTS.filter((e) => e.first).map((e) => e.id);
  const count = state.twoEventSeasons.includes(season) ? 2 : 1;
  const name = seasonName(season);
  const eligible = EVENTS.filter(
    (e) =>
      !e.first &&
      !state.used.includes(e.id) &&
      (!e.seasons || e.seasons.includes(name)) &&
      (e.from ?? 0) <= season &&
      holds(state.kingdom, e.when),
  );
  return createRng(`${state.seed}/draw/${season}`)
    .shuffle(eligible)
    .slice(0, count)
    .map((e) => e.id);
}

function beginSeason(state: ReignState, season: number): ReignState {
  const next = { ...state, season };
  const plan = drawPlan(next, season);
  return {
    ...next,
    plan,
    index: 0,
    used: [...state.used, ...plan],
    phase: plan.length > 0 ? 'council' : 'policy',
  };
}

export function start(seed: number): ReignState {
  const plan = createRng(`${seed}/plan`);
  const twoEventSeasons = plan
    .shuffle(Array.from({ length: SEASONS - 1 }, (_, i) => i + 1))
    .slice(0, plan.int(0, MAX_TWO_EVENT_SEASONS))
    .sort((a, b) => a - b);
  const state: ReignState = {
    seed,
    log: [],
    season: 0,
    phase: 'council',
    kingdom: START,
    policy: { tax: 'fair', army: 'hold', trade: { ...START.trade } },
    plan: [],
    index: 0,
    decisions: [],
    pending: [],
    history: [START.measures],
    seasons: [],
    debt: 0,
    end: null,
    reliability: drawReliability(seed),
    facts: drawFacts(seed),
    used: [],
    twoEventSeasons,
  };
  return beginSeason(state, 0);
}

function decide(state: ReignState, optionId: string): ReignState {
  const now = current(state);
  if (!now) throw new Error(`Can't decide in the ${state.phase} phase`);
  const option = now.event.options.find((o) => o.id === optionId);
  if (!option) throw new Error(`Event "${now.event.id}" has no option "${optionId}"`);
  const pending = option.later
    ? [
        ...state.pending,
        { due: state.season + option.later.in, effects: option.later.effects, from: now.event.id },
      ]
    : state.pending;
  const index = state.index + 1;
  return {
    ...state,
    kingdom: applyEffects(state.kingdom, option.now),
    decisions: [
      ...state.decisions,
      { season: state.season, event: now.event.id, option: option.id, heard: now.heard },
    ],
    pending,
    index,
    phase: index < state.plan.length ? 'council' : 'policy',
  };
}

const isPolicy = (policy: Policy) =>
  TAXES.includes(policy.tax) &&
  ARMY_LEVELS.includes(policy.army) &&
  NEIGHBOUR_IDS.every((id) => typeof policy.trade[id] === 'boolean');

function endSeason(state: ReignState, policy: Policy): ReignState {
  if (state.phase !== 'policy') throw new Error(`Can't end the season in the ${state.phase} phase`);
  if (!isPolicy(policy)) throw new Error('Not a policy');
  const { season, seed } = state;
  const last = season === SEASONS - 1;
  const before = state.kingdom.measures;

  // The policy: trade first, then the season's income and spending.
  const trade = tradeChanges(state.kingdom, policy);
  const book = ledger(state.kingdom, policy, season);
  let kingdom = applyEffects(state.kingdom, {
    trade: Object.fromEntries([
      ...trade.opened.map((id) => [id, true]),
      ...trade.closed.map((id) => [id, false]),
    ]),
    relations: Object.fromEntries(trade.closed.map((id) => [id, CLOSE_TRADE])),
  });
  const taxed = TAX_RATES[policy.tax];
  const unhappy = policy.tax === 'high' && kingdom.measures.happiness < HIGH_TAX_UNHAPPY.below;
  kingdom = applyEffects(kingdom, {
    gold: book.total,
    happiness: taxed.happiness,
    stability: unhappy ? HIGH_TAX_UNHAPPY.stability : 0,
  });
  const soldiers = ARMY_PAY[policy.army].military;
  let pending: Pending[] = soldiers
    ? [
        ...state.pending,
        { due: season + ARMY_DELAY, effects: { military: soldiers }, from: 'army' },
      ]
    : [...state.pending];

  // The harvest, with the season's luck.
  const harvest = Math.max(
    0,
    HARVEST[seasonName(season)] + createRng(`${seed}/harvest/${season}`).int(-1, 1),
  );
  const food = kingdom.measures.food + harvest - EATEN;
  const hungry = food < 0;
  kingdom = {
    ...kingdom,
    measures: { ...kingdom.measures, food: Math.max(0, food) },
  };
  if (hungry) kingdom = applyEffects(kingdom, { happiness: HUNGER });

  // This season's decrees: their facts are known now.
  const decisions = state.decisions.map((d) => {
    if (d.season !== season) return d;
    const event = eventById(d.event);
    const option = event.options.find((o) => o.id === d.option)!;
    const fact = state.facts[event.id]!;
    kingdom = applyEffects(kingdom, fact ? option.ifTrue : option.ifFalse);
    const verdicts = Object.fromEntries(d.heard.map((h) => [h.who, verdict(event, h.backs, fact)]));
    return { ...d, fact, verdicts, chosen: verdict(event, d.option, fact) };
  });

  // Effects due now. At the end of the reign, everything still to come is settled.
  const arrived = pending.filter((p) => last || p.due <= season);
  pending = pending.filter((p) => !arrived.includes(p));
  for (const p of arrived) kingdom = applyEffects(kingdom, p.effects);

  // Open trade warms relations; then the threats strike and drift.
  kingdom = applyEffects(kingdom, {
    relations: Object.fromEntries(
      NEIGHBOUR_IDS.filter((id) => kingdom.trade[id]).map((id) => [id, TRADE_WARMTH]),
    ),
  });
  const raid = raidDamage(kingdom);
  kingdom = driftThreats(applyEffects(kingdom, raid));

  // Stability follows the measures.
  const pulls = pressures(kingdom);
  kingdom = applyEffects(kingdom, { stability: pulls.reduce((sum, p) => sum + p.change, 0) });

  const debt = kingdom.measures.gold < 0 ? state.debt + 1 : 0;
  const end: End | null =
    kingdom.measures.stability <= 0
      ? 'revolt'
      : debt >= DEBT_SEASONS
        ? 'bankrupt'
        : last
          ? 'complete'
          : null;
  const record: SeasonRecord = {
    season,
    policy,
    ledger: book,
    harvest,
    hungry,
    raid,
    pressures: pulls,
    opened: trade.opened,
    refused: trade.refused,
    closed: trade.closed,
    arrived,
    before,
    after: kingdom.measures,
    relations: kingdom.relations,
    threats: kingdom.threats,
  };
  const ended: ReignState = {
    ...state,
    kingdom,
    policy: { tax: policy.tax, army: policy.army, trade: { ...kingdom.trade } },
    decisions,
    pending,
    history: [...state.history, kingdom.measures],
    seasons: [...state.seasons, record],
    debt,
    end,
    plan: [],
    index: 0,
  };
  if (end) return { ...ended, phase: 'ended' };
  if (season % 4 === 3) return { ...ended, phase: 'year' };
  return beginSeason(ended, season + 1);
}

/** The state after one more action. Throws if the action doesn't fit the state. */
export function apply(state: ReignState, action: Action): ReignState {
  const next = (() => {
    switch (action.type) {
      case 'decide':
        return decide(state, action.option);
      case 'end':
        return endSeason(state, action.policy);
      case 'next':
        if (state.phase !== 'year') throw new Error(`Can't go on in the ${state.phase} phase`);
        return beginSeason(state, state.season + 1);
    }
  })();
  return { ...next, log: [...state.log, action] };
}

/** The reign rebuilt from its seed and actions. */
export function replay(seed: number, log: readonly Action[]): ReignState {
  return log.reduce(apply, start(seed));
}
