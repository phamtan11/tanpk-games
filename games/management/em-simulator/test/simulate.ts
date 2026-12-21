/**
 * The balance simulator: plays many seeded runs with a simple policy and counts how they end.
 * Used by balance.test.ts, and by `pnpm --filter @tanpk-games/em-simulator balance`, which
 * prints the report.
 */
import { createRng, type Rng } from '@tanpk-games/platform';
import { ENDINGS } from '../src/content/index.ts';
import {
  METERS,
  type EndingId,
  type FocusId,
  type Meter,
  type Style,
} from '../src/content/types.ts';
import { styleProfile } from '../src/logic/report.ts';
import { act, FOCUS_IDS, newRun, options, type Option, type RunState } from '../src/logic/run.ts';

export interface Policy {
  readonly name: string;
  focus(state: RunState, rng: Rng): FocusId;
  choose(options: readonly Option[], state: RunState, rng: Rng): Option;
}

const pick = <T>(items: readonly T[], rng: Rng): T => items[rng.int(0, items.length - 1)] as T;
const affordable = (all: readonly Option[]) => all.filter((o) => o.affordable);

export const randomPolicy: Policy = {
  name: 'random',
  focus: (_state, rng) => pick(FOCUS_IDS, rng),
  choose: (all, _state, rng) => pick(affordable(all), rng),
};

const STYLE_FOCUS: Record<Style, FocusId | null> = {
  coach: 'one-to-ones',
  shield: 'focus-time',
  driver: 'push',
  director: null,
};

/** Always picks a choice of one style when it can afford one, otherwise any. */
export function stylePolicy(style: Style): Policy {
  return {
    name: `always ${style}`,
    focus: (_state, rng) => STYLE_FOCUS[style] ?? pick(FOCUS_IDS, rng),
    choose: (all, _state, rng) => {
      const options = affordable(all);
      const styled = options.filter((o) => o.choice.style === style);
      return pick(styled.length > 0 ? styled : options, rng);
    },
  };
}

/** Always picks the cheapest choice it can afford, or the dearest. */
export function costPolicy(which: 'cheapest' | 'dearest'): Policy {
  return {
    name: which,
    focus: (_state, rng) => pick(FOCUS_IDS, rng),
    choose: (all, _state, rng) => {
      const options = affordable(all);
      const costs = options.map((o) => o.cost);
      const target = which === 'cheapest' ? Math.min(...costs) : Math.max(...costs);
      return pick(
        options.filter((o) => o.cost === target),
        rng,
      );
    },
  };
}

/**
 * Always picks the choice that adds most to some meters, as a player who could see the effects
 * would. Players can't: this is the strongest simple strategy, not a fair one.
 */
export function greedyPolicy(...meters: Meter[]): Policy {
  const gain = (option: Option) => meters.reduce((sum, m) => sum + (option.deltas[m] ?? 0), 0);
  return {
    name: meters.length === METERS.length ? 'greedy, all meters' : `greedy ${meters.join('+')}`,
    focus: (_state, rng) => pick(FOCUS_IDS, rng),
    choose: (all, _state, rng) => {
      const options = affordable(all);
      const best = Math.max(...options.map(gain));
      return pick(
        options.filter((o) => gain(o) === best),
        rng,
      );
    },
  };
}

export const POLICIES: readonly Policy[] = [
  randomPolicy,
  stylePolicy('coach'),
  stylePolicy('director'),
  stylePolicy('shield'),
  stylePolicy('driver'),
  costPolicy('cheapest'),
  costPolicy('dearest'),
  greedyPolicy('trust'),
  greedyPolicy('delivery'),
  greedyPolicy('trust', 'delivery'),
  greedyPolicy('trust', 'delivery', 'morale', 'stakeholder'),
];

/** Plays one run to its end. `observe` sees the options of every decision. */
export function playRun(
  seed: number,
  policy: Policy,
  observe?: (options: readonly Option[]) => void,
): RunState {
  const rng = createRng(`policy/${policy.name}/${seed}`);
  let state = newRun(seed, 'real');
  while (state.phase !== 'ended') {
    if (state.phase === 'focus')
      state = act(state, { type: 'focus', focus: policy.focus(state, rng) });
    else if (state.phase === 'friday') state = act(state, { type: 'next' });
    else {
      const all = options(state);
      observe?.(all);
      state = act(state, { type: 'choose', choice: policy.choose(all, state, rng).choice.id });
    }
  }
  return state;
}

export interface Range {
  min: number;
  max: number;
  mean: number;
}

export interface Report {
  readonly policy: string;
  readonly runs: number;
  /** Share of runs, 0–1. */
  readonly endings: Record<EndingId, number>;
  readonly meters: Record<Meter, Range>;
  readonly styles: Record<Style, number>;
  /** Share of decisions where at least one choice cost more energy than was left. */
  readonly shortOfEnergy: number;
  /** How many runs drew each scene, and picked each choice ("1.1/0/one-to-one"). */
  readonly scenes: Map<string, number>;
  readonly choices: Map<string, number>;
}

export function simulate(policy: Policy, runs: number, firstSeed = 1): Report {
  const endings = Object.fromEntries(ENDINGS.map((e) => [e.id, 0])) as Record<EndingId, number>;
  const meters = Object.fromEntries(
    METERS.map((m) => [m, { min: Infinity, max: -Infinity, mean: 0 }]),
  ) as Record<Meter, Range>;
  const styles: Record<Style, number> = { coach: 0, director: 0, shield: 0, driver: 0 };
  const scenes = new Map<string, number>();
  const choices = new Map<string, number>();
  const count = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);

  let decisions = 0;
  let short = 0;
  const observe = (all: readonly Option[]) => {
    decisions++;
    if (all.some((o) => !o.affordable)) short++;
  };
  for (let seed = firstSeed; seed < firstSeed + runs; seed++) {
    const state = playRun(seed, policy, observe);
    endings[state.ending as EndingId] += 1 / runs;
    styles[styleProfile(state).top] += 1 / runs;
    for (const meter of METERS) {
      const range = meters[meter];
      const value = state.meters[meter];
      range.min = Math.min(range.min, value);
      range.max = Math.max(range.max, value);
      range.mean += value / runs;
    }
    for (const decision of state.decisions) {
      if (decision.step === 0) count(scenes, decision.sceneId);
      count(choices, `${decision.sceneId}/${decision.step}/${decision.choiceId}`);
    }
  }
  return {
    policy: policy.name,
    runs,
    endings,
    meters,
    styles,
    shortOfEnergy: short / decisions,
    scenes,
    choices,
  };
}

const percent = (share: number) => `${(share * 100).toFixed(1)}%`.padStart(6);

/** The report as a plain-text table. */
export function format(reports: readonly Report[]): string {
  const ids = ENDINGS.map((e) => e.id);
  const lines = [
    ['policy'.padEnd(24), ...ids.map((id) => id.padStart(10)), 'short of energy'.padStart(17)].join(
      '',
    ),
    ...reports.map((r) =>
      [
        r.policy.padEnd(24),
        ...ids.map((id) => percent(r.endings[id]).padStart(10)),
        percent(r.shortOfEnergy).padStart(17),
      ].join(''),
    ),
    '',
    'Final meters (min / mean / max):',
    ...reports.map(
      (r) =>
        `${r.policy.padEnd(24)}${METERS.map((m) => {
          const { min, mean, max } = r.meters[m];
          return `${m} ${min}/${Math.round(mean)}/${max}`;
        }).join('  ')}`,
    ),
  ];
  return lines.join('\n');
}
