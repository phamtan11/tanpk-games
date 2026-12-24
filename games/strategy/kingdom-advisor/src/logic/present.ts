/**
 * What the screens show, worked out from the reign: an option's effects as signs, the regions'
 * and threats' states, the ledger, the Chronicle's entries and the council's record. Pure, so
 * it is tested with the rules; the Svelte components only lay it out.
 */
import { ADVISORS, NEIGHBOURS, PRINCIPLES } from '../content/index.ts';
import {
  NEIGHBOUR_IDS,
  THREAT_IDS,
  type AdvisorId,
  type CouncilEvent,
  type Domain,
  type Effects,
  type Measure,
  type NeighbourId,
  type Option,
  type ThreatId,
} from '../content/types.ts';
import {
  need,
  relationWord,
  threatTargets,
  threatWord,
  type Kingdom,
  type Relation,
} from './kingdom.ts';
import { eventById, type Decision, type ReignState } from './reign.ts';
import { HARVEST, seasonName, tradeIncome, yearOf, type Policy } from './season.ts';
import { advisorTallies, followed, heldOf, records, type Tally } from './summary.ts';
import type { Verdict } from './verdict.ts';

export type Tone = 'up' | 'down' | 'unk';

/** One effect, as a sign: "+120 gold", "? food", "−1 raids in 2 seasons". */
export interface Chip {
  readonly tone: Tone;
  readonly text: string;
  readonly when?: string;
}

export const advisor = (id: AdvisorId) => ADVISORS.find((a) => a.id === id)!;
export const neighbour = (id: NeighbourId) => NEIGHBOURS.find((n) => n.id === id)!;
export const principleName = (id: string) => PRINCIPLES.find((p) => p.id === id)!.name;

/** 1,240 */
export const fmt = (n: number) => Math.abs(n).toLocaleString('en-GB');
/** +120, −80 or 0, with a true minus sign. */
export const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(n)}`;
/** −80, with a true minus sign, or 120. */
export const amount = (n: number) => `${n < 0 ? '−' : ''}${fmt(n)}`;

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "Tomas", "Tomas and Odran", "Tomas, Odran and Wren" */
export function list(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const THREAT_NAMES: Record<ThreatId, string> = {
  raids: 'raids',
  pirates: 'pirates',
  border: 'the border',
};

const months = (n: number) => (Math.abs(n) === 1 ? 'month' : 'months');

/** A measure's change in words: "+3 months food", "−240 gold", "+6 military". */
export function measureText(measure: Measure, change: number): string {
  if (measure === 'food') return `${signed(change)} ${months(change)} food`;
  return `${signed(change)} ${measure}`;
}

/** When a later effect arrives: "next season", "in 2 seasons". */
export const whenText = (seasons: number) =>
  seasons === 1 ? 'next season' : `in ${seasons} seasons`;

const MEASURE_KEYS: readonly Measure[] = ['gold', 'food', 'military', 'happiness', 'stability'];

/** Known effects as signs. A threat going up is bad news. */
export function effectChips(effects: Effects | undefined, when?: string): Chip[] {
  if (!effects) return [];
  const extra = when ? { when } : {};
  const chips: Chip[] = [];
  for (const m of MEASURE_KEYS) {
    const v = effects[m];
    if (v) chips.push({ tone: v > 0 ? 'up' : 'down', text: measureText(m, v), ...extra });
  }
  for (const id of NEIGHBOUR_IDS) {
    const v = effects.relations?.[id];
    if (v)
      chips.push({
        tone: v > 0 ? 'up' : 'down',
        text: `${signed(v)} ${neighbour(id).name}`,
        ...extra,
      });
  }
  for (const id of THREAT_IDS) {
    const v = effects.threats?.[id];
    if (v)
      chips.push({
        tone: v > 0 ? 'down' : 'up',
        text: `${signed(v)} ${THREAT_NAMES[id]}`,
        ...extra,
      });
  }
  for (const id of NEIGHBOUR_IDS) {
    const open = effects.trade?.[id];
    if (open !== undefined) {
      chips.push({
        tone: open ? 'up' : 'down',
        text: `Trade with ${neighbour(id).name} ${open ? 'opens' : 'closes'}`,
        ...extra,
      });
    }
  }
  return chips;
}

/** What an uncertain effect touches, as "?" signs: "? gold", "? Sael". */
export function uncertainChips(option: Option): Chip[] {
  const a = option.ifTrue ?? {};
  const b = option.ifFalse ?? {};
  const has = (get: (e: Effects) => unknown) => get(a) !== undefined || get(b) !== undefined;
  const chips: Chip[] = [];
  for (const m of MEASURE_KEYS) if (has((e) => e[m])) chips.push({ tone: 'unk', text: `? ${m}` });
  for (const id of NEIGHBOUR_IDS) {
    if (has((e) => e.relations?.[id] ?? e.trade?.[id]))
      chips.push({ tone: 'unk', text: `? ${neighbour(id).name}` });
  }
  for (const id of THREAT_IDS) {
    if (has((e) => e.threats?.[id])) chips.push({ tone: 'unk', text: `? ${THREAT_NAMES[id]}` });
  }
  return chips;
}

/** Everything an option is known to do, then what's uncertain, then what comes later. */
export const optionChips = (option: Option): Chip[] => [
  ...effectChips(option.now),
  ...uncertainChips(option),
  ...effectChips(option.later?.effects, option.later ? whenText(option.later.in) : undefined),
];

/** The advisors in the council who back an option, in the order they spoke. */
export const backers = (heard: readonly { who: AdvisorId; backs: string }[], optionId: string) =>
  heard.filter((h) => h.backs === optionId).map((h) => h.who);

// The realm

export interface Region {
  readonly id: 'fenlands' | 'northmarch' | 'crownvale' | 'riverholds' | 'saltmere';
  readonly name: string;
  readonly state: string;
  readonly warn: boolean;
  readonly up: boolean;
  readonly text: string;
  readonly view: View;
  readonly link: string;
}
export type View = 'realm' | 'treasury' | 'military' | 'diplomacy' | 'chronicle';

export function regions(k: Kingdom): Region[] {
  const { food, happiness, stability } = k.measures;
  const { raids, pirates } = k.threats;
  const trading = k.trade.sael || k.trade.kerrowan || k.trade.dunmarch;
  return [
    {
      id: 'fenlands',
      name: 'Fenlands',
      state: food === 0 ? 'Starving' : food < 3 ? 'Hungry' : 'Fed',
      warn: food < 3,
      up: false,
      text:
        food === 0
          ? 'The granaries are empty, and the villages are leaving for the towns.'
          : `The kingdom's granaries hold ${plural(food, 'month')} of food.`,
      view: 'treasury',
      link: 'See the food stores in the Treasury',
    },
    {
      id: 'northmarch',
      name: 'Northmarch',
      state: raids >= 3 ? 'Raided' : raids === 2 ? 'Watchful' : 'Calm',
      warn: raids >= 3,
      up: false,
      text:
        raids >= 3
          ? 'Riders from over the Dunmarch border are burning farms.'
          : raids === 2
            ? 'Riders have been seen on the Dunmarch border.'
            : 'The Dunmarch border is quiet.',
      view: 'military',
      link: 'See the threats in Military',
    },
    {
      id: 'crownvale',
      name: 'Crown Vale',
      state: happiness < 35 ? 'Restless' : stability < 40 ? 'Uneasy' : 'Calm',
      warn: happiness < 35 || stability < 40,
      up: false,
      text:
        happiness < 35
          ? "The capital's taverns are full of complaint."
          : stability < 40
            ? 'The court whispers about the crown.'
            : "The capital's markets are busy, and the court is calm.",
      view: 'chronicle',
      link: 'See the decrees in the Chronicle',
    },
    {
      id: 'riverholds',
      name: 'Riverholds',
      state: trading ? 'Prospering' : 'Quiet',
      warn: false,
      up: trading,
      text: trading
        ? 'River trade brings in gold every season.'
        : 'The river barges sit idle: no trade is open.',
      view: 'treasury',
      link: 'See trade in the Treasury',
    },
    {
      id: 'saltmere',
      name: 'Saltmere',
      state: pirates >= 3 ? 'Pirates' : 'Calm',
      warn: pirates >= 3,
      up: false,
      text:
        pirates >= 3
          ? 'Pirates prey on the ships off Saltmere.'
          : k.trade.sael
            ? "The port is busy. Sael's ships call each week."
            : 'The port is quiet.',
      view: 'diplomacy',
      link: 'See Sael in Diplomacy',
    },
  ];
}

/** The realm screen's one line: "Five regions: one hungry, one raided." */
export function realmSummary(k: Kingdom): string {
  const troubled = regions(k).filter((r) => r.warn);
  if (troubled.length === 0) return 'Five regions, all at peace.';
  const counts = new Map<string, number>();
  for (const r of troubled)
    counts.set(r.state.toLowerCase(), (counts.get(r.state.toLowerCase()) ?? 0) + 1);
  const words = ['no', 'one', 'two', 'three', 'four', 'five'];
  return `Five regions: ${list([...counts].map(([s, n]) => `${words[n]} ${s}`))}.`;
}

export type Trend = 'rising' | 'falling' | 'steady';

/** A relation's trend: against the end of the season before. */
export function relationTrend(state: ReignState, id: NeighbourId): Trend {
  const records = state.seasons;
  const before = records.length >= 2 ? records.at(-2)!.relations[id] : neighbour(id).relation;
  const now = state.kingdom.relations[id];
  return now > before ? 'rising' : now < before ? 'falling' : 'steady';
}

export const TREND_WORDS: Record<Trend, string> = {
  rising: 'Warming',
  falling: 'Cooling',
  steady: 'Steady',
};

export interface NeighbourView {
  readonly id: NeighbourId;
  readonly name: string;
  readonly character: string;
  readonly relation: Relation;
  readonly value: number;
  readonly trade: string;
  readonly trend: Trend;
  /** The relation at the end of each of the last four seasons, oldest first. */
  readonly history: readonly { season: string; relation: Relation; now: boolean }[];
  readonly inForce: readonly string[];
  /** The last decree that touched this neighbour. */
  readonly last: string | null;
}

const FLAG_NOTES: Partial<Record<string, [NeighbourId, string]>> = {
  loan: ['kerrowan', "Kerrowan's bankers hold Halvorne's loan."],
  alliance: ['sael', "Halvorne is in Sael's alliance."],
  match: ['kerrowan', "A royal marriage binds Halvorne to Kerrowan's house."],
  hostage: ['dunmarch', "The chief's son lives at Crown Vale as a guest."],
};

/** Whether an event's options touch a neighbour. */
const touches = (event: CouncilEvent, id: NeighbourId) =>
  event.options.some((o) =>
    [o.now, o.ifTrue, o.ifFalse, o.later?.effects].some(
      (e) => e?.relations?.[id] !== undefined || e?.trade?.[id] !== undefined,
    ),
  );

export function neighbours(state: ReignState): NeighbourView[] {
  const k = state.kingdom;
  return NEIGHBOUR_IDS.map((id) => {
    const n = neighbour(id);
    const income = tradeIncome(k, id);
    const recent = state.seasons.slice(-4);
    const decision = [...state.decisions].reverse().find((d) => touches(eventById(d.event), id));
    return {
      id,
      name: n.name,
      character: n.character,
      relation: relationWord(k.relations[id]),
      value: k.relations[id],
      trade: k.trade[id] ? `Trade open: +${income} gold a season` : 'No trade agreement',
      trend: relationTrend(state, id),
      history: recent.map((r, i) => ({
        season: capital(seasonName(r.season)),
        relation: relationWord(r.relations[id]),
        now: i === recent.length - 1,
      })),
      inForce: [
        ...(k.trade[id] ? [`River trade: +${income} gold a season`] : []),
        ...k.flags.flatMap((f) => {
          const note = FLAG_NOTES[f];
          return note && note[0] === id ? [note[1]] : [];
        }),
      ],
      last: decision ? `${eventById(decision.event).title}: ${decreeOf(decision)}.` : null,
    };
  });
}

// Military

export interface ThreatView {
  readonly id: ThreatId;
  readonly name: string;
  readonly level: number;
  readonly word: string;
  readonly source: string;
  readonly trend: Trend;
  readonly why: string;
}

const THREAT_INFO: Record<ThreatId, { name: string; source: string; why: string }> = {
  raids: {
    name: 'Dunmarch raiders',
    source: 'Riders over the Dunmarch border, in Northmarch.',
    why: "Raids follow Dunmarch's mood.",
  },
  pirates: {
    name: 'Pirates on the Narrow Sea',
    source: 'Ships off Saltmere.',
    why: 'The ships of Sael patrol while Sael trades with Halvorne.',
  },
  border: {
    name: 'Kerrowan',
    source: "Kerrowan's army, on the eastern border.",
    why: "The border follows Kerrowan's mood.",
  },
};

export function threats(k: Kingdom): ThreatView[] {
  const targets = threatTargets(k);
  return THREAT_IDS.map((id) => {
    const level = k.threats[id];
    const trend: Trend =
      targets[id] > level ? 'rising' : targets[id] < level ? 'falling' : 'steady';
    return { id, ...THREAT_INFO[id], level, word: threatWord(level), trend };
  });
}

/** "The army needs 54 to hold off the raids. It has 48." */
export function armyNeed(k: Kingdom): { need: number; short: number; worst: ThreatId } {
  const worst = THREAT_IDS.reduce((a, b) => (k.threats[b] > k.threats[a] ? b : a));
  return { need: need(k), short: Math.max(0, need(k) - k.measures.military), worst };
}

// The ledger and policy

export const TAX_WORDS = { low: 'low', fair: 'fair', high: 'high' } as const;
export const ARMY_WORDS = { cut: 'cut', hold: 'held', raise: 'raised' } as const;

/** The food the season's harvest should bring, before its luck: "1 to 3". */
export function harvestRange(season: number): [number, number] {
  const base = HARVEST[seasonName(season)];
  return [Math.max(0, base - 1), base + 1];
}

/** The policy as a short line for the next step card. */
export function policyLines(
  policy: Policy,
  k: Kingdom,
): { taxes: string; trade: string; army: string } {
  const open = NEIGHBOUR_IDS.filter((id) => policy.trade[id]).map((id) =>
    k.trade[id] ? neighbour(id).name : `${neighbour(id).name}, if it agrees`,
  );
  return {
    taxes: policy.tax,
    trade: open.length ? list(open) : 'none',
    army: ARMY_WORDS[policy.army],
  };
}

// The Chronicle

export const VERDICT_WORDS: Record<Verdict | 'pending', string> = {
  right: 'Held up',
  mixed: 'Mixed',
  wrong: "Didn't hold up",
  pending: 'Still to come',
};

export function decreeOf(d: Decision): string {
  return eventById(d.event).options.find((o) => o.id === d.option)!.decree;
}

export interface Entry {
  readonly id: string;
  readonly season: number;
  readonly title: string;
  readonly decree: string;
  readonly advice: readonly {
    who: AdvisorId;
    said: string;
    verdict: Verdict | 'pending';
    followed: boolean;
  }[];
  /** What happened, once the season is over. */
  readonly outcome: string | null;
  readonly reveal: string | null;
  readonly principle: string | null;
  readonly lesson: string | null;
  /** Effects still to come. */
  readonly later: string | null;
}

export function entry(d: Decision): Entry {
  const event = eventById(d.event);
  const option = event.options.find((o) => o.id === d.option)!;
  const known = d.fact !== undefined;
  return {
    id: `${d.season}-${d.event}`,
    season: d.season,
    title: event.title,
    decree: `By order of the crown: ${option.decree}.`,
    advice: d.heard.map((h) => ({
      who: h.who,
      said: h.says,
      verdict: d.verdicts?.[h.who] ?? 'pending',
      followed: h.backs === d.option,
    })),
    outcome: known ? option.outcome[d.fact ? 0 : 1] : null,
    reveal: known ? event.fact.reveal[d.fact ? 0 : 1] : null,
    principle: known ? principleName(event.principle) : null,
    lesson: known ? event.lesson : null,
    later: option.later
      ? `${list(effectChips(option.later.effects).map((c) => c.text))}, ${whenText(option.later.in)} after the decree.`
      : null,
  };
}

export interface SeasonPage {
  readonly season: number;
  readonly name: string;
  readonly short: string;
  readonly now: boolean;
  readonly entries: readonly Entry[];
}

/** The Chronicle's pages: every season so far, the one being played last. */
export function seasonPages(state: ReignState): SeasonPage[] {
  return Array.from({ length: state.season + 1 }, (_, season) => ({
    season,
    name: `${capital(seasonName(season))}, year ${yearOf(season)}`,
    short: capital(seasonName(season)),
    now: season === state.season && state.phase !== 'ended' && state.phase !== 'year',
    entries: state.decisions.filter((d) => d.season === season).map(entry),
  }));
}

const DOMAIN_WORDS: Record<Domain, string> = {
  gold: 'gold',
  food: 'food',
  war: 'war',
  neighbours: 'the neighbours',
  people: 'the people',
};

/** Right if most of it held up, wrong if most didn't, mixed if half did. */
const share = (right: number, of: number): Verdict =>
  right * 2 > of ? 'right' : right * 2 === of ? 'mixed' : 'wrong';

const times = (n: number) =>
  n === 0 ? 'never' : n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;

export interface RecordView {
  readonly who: AdvisorId;
  readonly heard: string;
  readonly lines: readonly { verdict: Verdict | 'pending'; text: string }[];
}

/** The council's record: how each advisor's advice held up, by domain. */
export function councilRecord(state: ReignState): RecordView[] {
  const byDomain = records(state.decisions);
  const f = followed(state.decisions);
  return ADVISORS.map((a) => {
    const heard = state.decisions.filter((d) => d.heard.some((h) => h.who === a.id)).length;
    const pending = state.decisions.filter(
      (d) => d.fact === undefined && d.heard.some((h) => h.who === a.id),
    ).length;
    const lines: { verdict: Verdict | 'pending'; text: string }[] = Object.entries(
      byDomain[a.id],
    ).map(([domain, { right, of }]) => ({
      verdict: share(right, of),
      text: `Held up about ${DOMAIN_WORDS[domain as Domain]}: ${right} of ${of}`,
    }));
    if (pending)
      lines.push({
        verdict: 'pending',
        text: `${plural(pending, 'piece')} of advice still to come`,
      });
    return {
      who: a.id,
      heard: heard
        ? `Heard ${times(heard)}, followed ${times(f.byAdvisor[a.id])}.`
        : 'Not yet heard.',
      lines,
    };
  });
}

/** "Right 4 of 7 times about war, 1 of 4 about gold." */
export function recordLine(state: ReignState, who: AdvisorId): string {
  const byDomain = Object.entries(records(state.decisions)[who]).sort((a, b) => b[1].of - a[1].of);
  if (byDomain.length === 0) return 'Never spoke this reign.';
  const parts = byDomain.map(
    ([domain, { right, of }], i) =>
      `${i === 0 ? 'Held up ' : ''}${right} of ${of} ${i === 0 ? 'times ' : ''}about ${DOMAIN_WORDS[domain as Domain]}`,
  );
  return `${parts.join(', ')}.`;
}

/** Whose advice held up over some decisions, best first. */
export function heldUp(
  decisions: readonly Decision[],
): { who: AdvisorId; tally: Tally; verdict: Verdict }[] {
  const tallies = advisorTallies(decisions);
  return ADVISORS.filter((a) => heldOf(tallies[a.id]) > 0)
    .map((a) => ({
      who: a.id,
      tally: tallies[a.id],
      verdict: share(tallies[a.id].right, heldOf(tallies[a.id])),
    }))
    .sort((a, b) => b.tally.right / heldOf(b.tally) - a.tally.right / heldOf(a.tally));
}

/** "Autumn, year 1" */
export const seasonLabel = (season: number) =>
  `${capital(seasonName(season))}, year ${yearOf(season)}`;

// What changed, and what's to come

export interface Line {
  readonly chip: Chip;
  readonly why: string;
}

const PRESSURE_WHY: Record<string, string> = {
  food: 'Stores running low',
  gold: 'The treasury in debt',
  army: 'An army too small for the threats',
  happiness: 'The mood of the people',
};

/** What the last season's end did, line by line. */
export function lastSeason(state: ReignState): Line[] {
  const record = state.seasons.at(-1);
  if (!record) return [];
  const lines: Line[] = [];
  const gold = record.ledger.total;
  if (gold)
    lines.push({
      chip: { tone: gold > 0 ? 'up' : 'down', text: measureText('gold', gold) },
      why: 'Taxes, trade and spending',
    });
  const food = record.harvest + record.ledger.eaten;
  if (food)
    lines.push({
      chip: { tone: food > 0 ? 'up' : 'down', text: measureText('food', food) },
      why: 'The harvest, less what was eaten',
    });
  if (record.hungry)
    lines.push({
      chip: { tone: 'down', text: measureText('happiness', -8) },
      why: 'The food ran out',
    });
  if (record.policy.tax !== 'fair') {
    const change = record.policy.tax === 'low' ? 3 : -6;
    lines.push({
      chip: { tone: change > 0 ? 'up' : 'down', text: measureText('happiness', change) },
      why: `${capital(record.policy.tax)} taxes`,
    });
  }
  for (const d of state.decisions.filter((x) => x.season === record.season)) {
    const option = eventById(d.event).options.find((o) => o.id === d.option)!;
    for (const chip of effectChips(d.fact ? option.ifTrue : option.ifFalse)) {
      lines.push({ chip, why: eventById(d.event).title });
    }
  }
  for (const p of record.arrived) {
    for (const chip of effectChips(p.effects)) {
      lines.push({
        chip,
        why: p.from === 'army' ? "The army's pay, two seasons ago" : eventById(p.from).title,
      });
    }
  }
  for (const chip of effectChips(record.raid))
    lines.push({ chip, why: 'Raids the army could not stop' });
  for (const id of record.opened)
    lines.push({
      chip: { tone: 'up', text: `Trade with ${neighbour(id).name} opens` },
      why: "The season's policy",
    });
  for (const id of record.closed)
    lines.push({
      chip: { tone: 'down', text: `Trade with ${neighbour(id).name} closes` },
      why: "The season's policy",
    });
  for (const id of record.refused) {
    lines.push({
      chip: { tone: 'down', text: `${neighbour(id).name} refused to trade` },
      why: `${neighbour(id).name} is ${relationWord(state.kingdom.relations[id]).toLowerCase()}`,
    });
  }
  for (const p of record.pressures) {
    lines.push({
      chip: { tone: p.change > 0 ? 'up' : 'down', text: measureText('stability', p.change) },
      why: PRESSURE_WHY[p.reason]!,
    });
  }
  return lines;
}

/** Effects still to come: decrees whose outcome waits on the season's end, and later effects. */
export function stillToCome(state: ReignState): Line[] {
  const lines: Line[] = [];
  for (const d of state.decisions.filter((x) => x.fact === undefined)) {
    const option = eventById(d.event).options.find((o) => o.id === d.option)!;
    for (const chip of uncertainChips(option)) {
      lines.push({
        chip: { ...chip, when: 'at the end of the season' },
        why: eventById(d.event).title,
      });
    }
  }
  for (const p of state.pending) {
    const wait = p.due - state.season;
    const when = wait <= 0 ? 'at the end of the season' : whenText(wait);
    for (const chip of effectChips(p.effects)) {
      lines.push({
        chip: { ...chip, when },
        why: p.from === 'army' ? "The army's pay" : eventById(p.from).title,
      });
    }
  }
  return lines;
}

// The end of a year and of the reign

/** One line a season: the decrees sealed in it. */
export function yearLines(state: ReignState, year: number): { season: string; text: string }[] {
  const first = (year - 1) * 4;
  return [0, 1, 2, 3]
    .map((i) => first + i)
    .filter((s) => s <= state.season)
    .map((s) => {
      const labels = state.decisions
        .filter((d) => d.season === s)
        .map((d) => eventById(d.event).options.find((o) => o.id === d.option)!.label);
      return {
        season: capital(seasonName(s)),
        text: labels.length ? `${labels.join('. ')}.` : 'No decree.',
      };
    });
}

/** The advice the player followed over the reign, for the last page. */
export function followedView(state: ReignState) {
  const f = followed(state.decisions);
  const byAdvisor = ADVISORS.map((a) => ({
    who: a.id,
    followed: f.byAdvisor[a.id],
    heard: state.decisions.reduce((n, d) => n + (d.heard.some((h) => h.who === a.id) ? 1 : 0), 0),
  })).filter((r) => r.heard > 0);
  return { heard: f.heard, followed: heldOf(f.tally), tally: f.tally, byAdvisor };
}
