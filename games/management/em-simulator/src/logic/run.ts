/**
 * A run of the Simulator as a pure state machine. A run is its seed, its mode and the list of
 * actions taken: the state is rebuilt by replaying them (`replay`), which is also how a saved
 * run is restored and how the retro asks "what if".
 *
 * Each week: pick a Monday focus, then play the week's scenes (4 of the pool), then Friday
 * applies the delayed effects and shows the retro. After the last Friday, the run ends.
 */
import { createRng } from '@tanpk-games/platform';
import { ENDINGS, FRIDAY_RULES, SCENES, type Flag } from '../content/index.ts';
import {
  TRAITS,
  type EndingId,
  type FocusId,
  type Meters,
  type Scene,
  type Step,
  type Traits,
} from '../content/types.ts';
import { holds, type Facts, type Flags } from './conditions.ts';
import { applyDeltas, difference, resolve, type ChoiceContext, type Resolved } from './resolve.ts';

export const WEEKS = 3;
export const SCENES_PER_WEEK = 4;
export const ENERGY_PER_WEEK = 4;
export const START_METERS: Meters = { trust: 55, delivery: 35, morale: 60, stakeholder: 50 };

export type Mode = 'mentor' | 'real';
export const MODES: readonly Mode[] = ['mentor', 'real'];
export const FOCUS_IDS: readonly FocusId[] = ['one-to-ones', 'focus-time', 'push'];

export type Action =
  | { readonly type: 'focus'; readonly focus: FocusId }
  | { readonly type: 'choose'; readonly choice: string }
  | { readonly type: 'next' };

export type Phase = 'focus' | 'scene' | 'friday' | 'ended';

export interface Decision {
  readonly week: number;
  readonly sceneId: string;
  /** 0, or 1 for a scene's second decision. */
  readonly step: number;
  readonly choiceId: string;
  readonly cost: number;
  readonly outcome: string;
  /** How much each meter actually moved. */
  readonly change: Partial<Meters>;
  /** The run just before the decision, to resolve the other choices in the retro. */
  readonly context: ChoiceContext;
}

export interface FridayEffect {
  readonly ruleId: string;
  readonly text: string;
}

export interface Friday {
  readonly week: number;
  readonly effects: readonly FridayEffect[];
  /** How much each meter moved on Friday, all rules together. */
  readonly change: Partial<Meters>;
  /** The meters after Friday. */
  readonly meters: Meters;
}

export interface RunState {
  readonly seed: number;
  readonly mode: Mode;
  readonly traits: Traits;
  readonly log: readonly Action[];
  readonly week: number;
  readonly phase: Phase;
  readonly focus: FocusId | null;
  /** Monday focus picked each week, in order. */
  readonly focuses: readonly FocusId[];
  readonly energy: number;
  readonly meters: Meters;
  readonly flags: Flags;
  /** The week's scene ids, in the order they happen. */
  readonly plan: readonly string[];
  /** The scene being played: an index into `plan`. */
  readonly index: number;
  /** The decision within the scene: 0, or 1 for its `then`. */
  readonly step: number;
  readonly decisions: readonly Decision[];
  readonly fridays: readonly Friday[];
  readonly ending: EndingId | null;
}

const sceneMap = new Map(SCENES.map((scene) => [scene.id, scene]));

export function sceneById(id: string): Scene {
  const scene = sceneMap.get(id);
  if (!scene) throw new Error(`Unknown scene "${id}"`);
  return scene;
}

/** A scene's first decision, or its `then`. */
export function stepOf(scene: Scene, step: number): Step {
  if (step === 0) return scene;
  if (step === 1 && scene.then) return scene.then;
  throw new Error(`Scene "${scene.id}" has no step ${step}`);
}

/** The two traits for this run, drawn from the seed. */
export function drawTraits(seed: number): Traits {
  const rng = createRng(`${seed}/traits`);
  const pick = <T>(options: readonly T[]) => options[rng.int(0, options.length - 1)] as T;
  return { linh: pick(TRAITS.linh), minh: pick(TRAITS.minh) };
}

const isPayoff = (scene: Scene) => scene.pin === true || scene.when !== undefined;

/**
 * The week's scenes: every pinned scene and every payoff whose condition holds, then scenes
 * drawn at random from the rest, up to SCENES_PER_WEEK, in the order they happen.
 */
export function drawWeek(week: number, facts: Facts, seed: number, played: ReadonlySet<string>) {
  const eligible = SCENES.filter(
    (scene) =>
      scene.weeks[0] <= week &&
      week <= scene.weeks[1] &&
      !played.has(scene.id) &&
      (scene.when === undefined || holds(scene.when, facts)),
  );
  const slots = new Set<string>();
  for (const scene of eligible) {
    if (slots.has(scene.slot)) throw new Error(`Two versions of scene ${scene.slot} can be drawn`);
    slots.add(scene.slot);
  }
  const fixed = eligible.filter(isPayoff);
  if (fixed.length > SCENES_PER_WEEK) {
    throw new Error(`Week ${week} has ${fixed.length} scenes that must be drawn`);
  }
  const rest = createRng(`${seed}/week/${week}`)
    .shuffle(eligible.filter((scene) => !isPayoff(scene)))
    .slice(0, SCENES_PER_WEEK - fixed.length);
  const chosen = new Set([...fixed, ...rest]);
  return eligible.filter((scene) => chosen.has(scene)).map((scene) => scene.id);
}

export function newRun(seed: number, mode: Mode): RunState {
  return {
    seed: seed >>> 0,
    mode,
    traits: drawTraits(seed >>> 0),
    log: [],
    week: 1,
    phase: 'focus',
    focus: null,
    focuses: [],
    energy: ENERGY_PER_WEEK,
    meters: START_METERS,
    flags: {},
    plan: [],
    index: 0,
    step: 0,
    decisions: [],
    fridays: [],
    ending: null,
  };
}

/** The scene being played, while the phase is "scene". */
export function currentScene(state: RunState): Scene | undefined {
  const id = state.phase === 'scene' ? state.plan[state.index] : undefined;
  return id === undefined ? undefined : sceneById(id);
}

export function contextOf(state: RunState, sceneId: string): ChoiceContext {
  return {
    seed: state.seed,
    sceneId,
    traits: state.traits,
    flags: state.flags,
    meters: state.meters,
    focus: state.focus,
  };
}

export interface Option extends Resolved {
  readonly affordable: boolean;
}

/** The current decision's choices, resolved for this run, with whether each is affordable. */
export function options(state: RunState): Option[] {
  const scene = currentScene(state);
  if (!scene) return [];
  const context = contextOf(state, scene.id);
  return stepOf(scene, state.step).choices.map((choice) => {
    const resolved = resolve(choice, context);
    return { ...resolved, affordable: resolved.cost <= state.energy };
  });
}

function applyFlags(flags: Flags, set: readonly Flag[], clear: readonly Flag[]): Flags {
  const out: Partial<Record<Flag, number>> = { ...flags };
  for (const name of set) out[name] = (out[name] ?? 0) + 1;
  for (const name of clear) delete out[name];
  return out;
}

function friday(state: RunState): RunState {
  // Every rule sees the week as it ended, so their order doesn't matter. The Monday focus
  // changes the week's choices, not these.
  const fired = new Set(state.fridays.flatMap((f) => f.effects.map((e) => e.ruleId)));
  const rules = FRIDAY_RULES.filter(
    (rule) =>
      (rule.weeks === undefined || (rule.weeks[0] <= state.week && state.week <= rule.weeks[1])) &&
      !(rule.once && fired.has(rule.id)) &&
      holds(rule.when, state),
  );
  let meters = state.meters;
  let flags = state.flags;
  for (const rule of rules) {
    meters = applyDeltas(meters, rule.effects.meters);
    flags = applyFlags(flags, rule.effects.set, rule.effects.clear);
  }
  const record: Friday = {
    week: state.week,
    effects: rules.map((rule) => ({ ruleId: rule.id, text: rule.text })),
    change: difference(state.meters, meters),
    meters,
  };
  return { ...state, phase: 'friday', meters, flags, fridays: [...state.fridays, record] };
}

/** The ending for the run as it stands: the first whose condition holds. */
export function endingOf(facts: Facts): EndingId {
  const ending = ENDINGS.find((e) => holds(e.when, facts));
  if (!ending) throw new Error('No ending matches: the last ending must always hold');
  return ending.id;
}

function choose(state: RunState, choiceId: string): RunState {
  const scene = currentScene(state) as Scene;
  const option = options(state).find((o) => o.choice.id === choiceId);
  if (!option) throw new Error(`Scene "${scene.id}" has no choice "${choiceId}" here`);
  if (!option.affordable) {
    throw new Error(`"${choiceId}" costs ${option.cost} energy, and ${state.energy} is left`);
  }
  const meters = applyDeltas(state.meters, option.deltas);
  const decision: Decision = {
    week: state.week,
    sceneId: scene.id,
    step: state.step,
    choiceId,
    cost: option.cost,
    outcome: option.outcome,
    change: difference(state.meters, meters),
    context: contextOf(state, scene.id),
  };
  const next: RunState = {
    ...state,
    energy: state.energy - option.cost,
    meters,
    flags: applyFlags(state.flags, option.effects.set, option.effects.clear),
    decisions: [...state.decisions, decision],
  };
  if (state.step === 0 && scene.then) return { ...next, step: 1 };
  const index = state.index + 1;
  if (index < state.plan.length) return { ...next, index, step: 0 };
  return friday({ ...next, index, step: 0 });
}

function startWeek(state: RunState, focus: FocusId): RunState {
  const played = new Set(state.decisions.map((d) => d.sceneId));
  return {
    ...state,
    phase: 'scene',
    focus,
    focuses: [...state.focuses, focus],
    energy: ENERGY_PER_WEEK,
    plan: drawWeek(state.week, state, state.seed, played),
    index: 0,
    step: 0,
  };
}

function endWeek(state: RunState): RunState {
  if (state.week < WEEKS) {
    return { ...state, week: state.week + 1, phase: 'focus', focus: null, plan: [], index: 0 };
  }
  return { ...state, phase: 'ended', ending: endingOf(state) };
}

/** The run after one action. Throws if the action doesn't fit the run's phase. */
export function act(state: RunState, action: Action): RunState {
  let next: RunState;
  if (state.phase === 'focus' && action.type === 'focus' && FOCUS_IDS.includes(action.focus)) {
    next = startWeek(state, action.focus);
  } else if (state.phase === 'scene' && action.type === 'choose') {
    next = choose(state, action.choice);
  } else if (state.phase === 'friday' && action.type === 'next') {
    next = endWeek(state);
  } else {
    throw new Error(`Can't ${JSON.stringify(action)} while the run is at "${state.phase}"`);
  }
  return { ...next, log: [...state.log, action] };
}

/** Rebuilds a run from its actions. Throws if any action no longer fits. */
export function replay(seed: number, mode: Mode, log: readonly Action[]): RunState {
  return log.reduce(act, newRun(seed, mode));
}

/**
 * The run just before its decision number `decision` (counting from 0), for a "what if"
 * replay: the same seed, traits and luck, with that decision still to make.
 */
export function rewind(state: RunState, decision: number): RunState {
  let seen = -1;
  const at = state.log.findIndex((action) => action.type === 'choose' && ++seen === decision);
  if (at === -1) throw new Error(`The run has no decision ${decision}`);
  return replay(state.seed, state.mode, state.log.slice(0, at));
}
