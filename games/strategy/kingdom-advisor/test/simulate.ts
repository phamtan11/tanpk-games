/**
 * Plays many reigns with simple strategies, for the balance test and `pnpm balance`. A strategy
 * takes the council's advice; a style sets the season's policy. Strategies are compared under the
 * same sensible style, so only the way they take advice differs.
 */
import { createRng, type Rng } from '@tanpk-games/platform';
import { ADVISORS, EVENTS, TITLES } from '../src/content/index.ts';
import {
  ADVISOR_IDS,
  type AdvisorId,
  type NeighbourId,
  type TitleId,
} from '../src/content/types.ts';
import { need } from '../src/logic/kingdom.ts';
import {
  apply,
  current,
  draftPolicy,
  start,
  type Heard,
  type ReignState,
} from '../src/logic/reign.ts';
import type { Policy } from '../src/logic/season.ts';
import { willTrade } from '../src/logic/season.ts';
import { advisorTallies, followed, heldOf, title } from '../src/logic/summary.ts';
import { bestOption } from '../src/logic/verdict.ts';

export interface Strategy {
  readonly name: string;
  readonly choose: (state: ReignState, heard: readonly Heard[], rng: Rng) => string;
}

const pick = <T>(items: readonly T[], rng: Rng) => items[rng.int(0, items.length - 1)]!;

export const randomStrategy: Strategy = {
  name: 'random',
  choose: (state, _heard, rng) => pick(current(state)!.event.options, rng).id,
};

/** Follows one advisor whenever they speak, and a random speaker otherwise. */
export const follow = (who: AdvisorId): Strategy => ({
  name: `follow ${who}`,
  choose: (_state, heard, rng) => (heard.find((h) => h.who === who) ?? pick(heard, rng)).backs,
});

/**
 * Weighs the council as the game teaches: ignores advice an advisor would give whatever they
 * believed (their agenda talking), then follows whoever is most reliable in the event's domain.
 */
export const weigh: Strategy = {
  name: 'weigh',
  choose: (state, heard, rng) => {
    const event = current(state)!.event;
    const informed = heard.filter((h) => {
      const advice = event.advice.find((a) => a.who === h.who)!;
      return advice.backs[0] !== advice.backs[1];
    });
    if (informed.length === 0) return pick(heard, rng).backs;
    const base = (h: Heard) => ADVISORS.find((a) => a.id === h.who)!.reliability[event.domain];
    return informed.reduce((best, h) => (base(h) > base(best) ? h : best)).backs;
  },
};

/** An upper bound: a player who knew every hidden fact. */
export const oracle: Strategy = {
  name: 'oracle',
  choose: (state) => {
    const event = current(state)!.event;
    return bestOption(event, state.facts[event.id]!).id;
  },
};

export const STRATEGIES: readonly Strategy[] = [
  weigh,
  ...ADVISOR_IDS.map(follow),
  randomStrategy,
  oracle,
];

/** How a simulated ruler sets the season's policy. */
export interface Style {
  readonly name: string;
  readonly policy: (state: ReignState) => Policy;
}

/** Opens trade wherever the neighbour will trade, and keeps open what is open. */
function openTrade(state: ReignState): Policy['trade'] {
  const draft = draftPolicy(state);
  return Object.fromEntries(
    Object.entries(draft.trade).map(([id, open]) => [
      id,
      open || willTrade(state.kingdom, id as NeighbourId),
    ]),
  ) as Policy['trade'];
}

/** Raises the army when it is short and there is gold, and cuts it when it is well over. */
function keepUp(state: ReignState, over = 20): Policy['army'] {
  const gap = need(state.kingdom) - state.kingdom.measures.military;
  return gap > 0 && state.kingdom.measures.gold > 300 ? 'raise' : gap < -over ? 'cut' : 'hold';
}

/** The default: fair taxes unless short, an army that keeps up, open trade. */
export const sensible: Style = {
  name: 'sensible',
  policy: (state) => {
    const m = state.kingdom.measures;
    const tax = m.gold < 400 ? 'high' : m.happiness < 45 && m.gold > 900 ? 'low' : 'fair';
    return { tax, army: keepUp(state), trade: openTrade(state) };
  },
};

/** Low taxes whenever the treasury can bear them. */
export const generous: Style = {
  name: 'generous',
  policy: (state) => ({
    tax:
      state.kingdom.measures.gold > 500
        ? 'low'
        : state.kingdom.measures.gold < 200
          ? 'high'
          : 'fair',
    army: keepUp(state),
    trade: openTrade(state),
  }),
};

/** High taxes while the people will bear them, and a lean army. */
export const thrifty: Style = {
  name: 'thrifty',
  policy: (state) => ({
    tax: state.kingdom.measures.happiness >= 50 ? 'high' : 'fair',
    army: keepUp(state, 5),
    trade: openTrade(state),
  }),
};

/** Raises the army whenever there is gold for it. */
export const martial: Style = {
  name: 'martial',
  policy: (state) => ({
    tax: state.kingdom.measures.gold < 600 ? 'high' : 'fair',
    army: state.kingdom.measures.gold > 400 ? 'raise' : 'hold',
    trade: openTrade(state),
  }),
};

export const STYLES: readonly Style[] = [sensible, generous, thrifty, martial];

export function play(seed: number, strategy: Strategy, style: Style = sensible): ReignState {
  let state = start(seed);
  const rng = createRng(`${seed}/player`);
  for (let guard = 0; guard < 200 && state.phase !== 'ended'; guard++) {
    if (state.phase === 'council') {
      const now = current(state)!;
      state = apply(state, { type: 'decide', option: strategy.choose(state, now.heard, rng) });
    } else if (state.phase === 'policy') {
      state = apply(state, { type: 'end', policy: style.policy(state) });
    } else {
      state = apply(state, { type: 'next' });
    }
  }
  return state;
}

export interface Report {
  readonly strategy: string;
  readonly runs: number;
  readonly complete: number;
  readonly revolt: number;
  readonly bankrupt: number;
  /** Mean stability at the end, 0 for a reign that ended early. */
  readonly stability: number;
  /** Share of the chosen options that turned out best. */
  readonly bestChoices: number;
  /** Share of followed advice that held up. */
  readonly heldUp: number;
  readonly titles: Record<TitleId, number>;
  /** Share of each advisor's advice that held up, over every reign. */
  readonly advisors: Record<AdvisorId, number>;
  readonly events: Map<string, number>;
  readonly options: Map<string, number>;
  readonly eventsPerReign: number;
  readonly final: { gold: number[]; food: number[]; military: number[]; happiness: number[] };
}

export function simulate(
  strategy: Strategy,
  runs: number,
  from = 1,
  style: Style = sensible,
): Report {
  let complete = 0;
  let revolt = 0;
  let bankrupt = 0;
  let stability = 0;
  let best = 0;
  let chosen = 0;
  let held = 0;
  let heard = 0;
  let decided = 0;
  const titles = Object.fromEntries(TITLES.map((t) => [t.id, 0])) as Record<TitleId, number>;
  const right = Object.fromEntries(ADVISOR_IDS.map((id) => [id, [0, 0]])) as Record<
    AdvisorId,
    [number, number]
  >;
  const events = new Map<string, number>(EVENTS.map((e) => [e.id, 0]));
  const options = new Map<string, number>();
  const final = {
    gold: [] as number[],
    food: [] as number[],
    military: [] as number[],
    happiness: [] as number[],
  };
  for (let seed = from; seed < from + runs; seed++) {
    const state = play(seed, strategy, style);
    if (state.end === 'complete') complete++;
    if (state.end === 'revolt') revolt++;
    if (state.end === 'bankrupt') bankrupt++;
    stability += state.end === 'complete' ? state.kingdom.measures.stability : 0;
    titles[title(state).id]++;
    for (const key of Object.keys(final) as (keyof typeof final)[])
      final[key].push(state.kingdom.measures[key]);
    for (const d of state.decisions) {
      decided++;
      events.set(d.event, (events.get(d.event) ?? 0) + 1);
      const key = `${d.event}/${d.option}`;
      options.set(key, (options.get(key) ?? 0) + 1);
      if (d.chosen) {
        chosen++;
        if (d.chosen === 'right') best++;
      }
    }
    const f = followed(state.decisions);
    held += f.tally.right;
    heard += heldOf(f.tally);
    const tallies = advisorTallies(state.decisions);
    for (const id of ADVISOR_IDS) {
      right[id][0] += tallies[id].right;
      right[id][1] += heldOf(tallies[id]);
    }
  }
  const share = (n: number) => n / runs;
  return {
    strategy: style === sensible ? strategy.name : `${strategy.name}, ${style.name}`,
    runs,
    complete: share(complete),
    revolt: share(revolt),
    bankrupt: share(bankrupt),
    stability: stability / runs,
    bestChoices: chosen ? best / chosen : 0,
    heldUp: heard ? held / heard : 0,
    titles: Object.fromEntries(Object.entries(titles).map(([id, n]) => [id, share(n)])) as Record<
      TitleId,
      number
    >,
    advisors: Object.fromEntries(
      ADVISOR_IDS.map((id) => [id, right[id][1] ? right[id][0] / right[id][1] : 0]),
    ) as Record<AdvisorId, number>,
    events,
    options,
    eventsPerReign: decided / runs,
    final,
  };
}

const pct = (n: number) => `${Math.round(n * 100)}%`.padStart(4);
const range = (values: number[]) => `${Math.min(...values)}..${Math.max(...values)}`;

export function format(reports: readonly Report[]): string {
  const lines = reports.map(
    (r) =>
      `${r.strategy.padEnd(20)} complete ${pct(r.complete)}  revolt ${pct(r.revolt)}  bankrupt ${pct(r.bankrupt)}  stability ${r.stability.toFixed(1).padStart(5)}  best ${pct(r.bestChoices)}  held ${pct(r.heldUp)}  events ${r.eventsPerReign.toFixed(1)}`,
  );
  const first = reports[0]!;
  const titles = reports.map(
    (r) =>
      `${r.strategy.padEnd(20)} ${Object.entries(r.titles)
        .map(([id, n]) => `${id} ${pct(n)}`)
        .join(' ')}`,
  );
  return [
    ...lines,
    '',
    'Titles',
    ...titles,
    '',
    `Advice that held up, by advisor (${first.strategy})`,
    Object.entries(first.advisors)
      .map(([id, n]) => `${id} ${pct(n)}`)
      .join(' '),
    '',
    `Final ranges (${first.strategy}): gold ${range(first.final.gold)}, food ${range(first.final.food)}, military ${range(first.final.military)}, happiness ${range(first.final.happiness)}`,
  ].join('\n');
}
