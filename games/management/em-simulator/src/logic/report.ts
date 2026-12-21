/**
 * What the Friday retro and the end-of-run report show: the decisions that moved the meters
 * most, what the other choices would have done, and the style profile.
 */
import { STYLES, type Choice, type Meters, type Style } from '../content/types.ts';
import { applyDeltas, difference, odds, resolve, type ChoiceContext } from './resolve.ts';
import { sceneById, stepOf, type Decision, type RunState } from './run.ts';

export interface Alternative {
  readonly choiceId: string;
  readonly label: string;
  readonly cost: number;
  readonly outcome: string;
  /** How much each meter would have moved. */
  readonly change: Partial<Meters>;
  /** When luck played a part: the chance of this outcome. */
  readonly chance: number | undefined;
}

export interface KeyMoment {
  /** The decision's place in the run (an index into `decisions`), for a "what if" replay. */
  readonly index: number;
  readonly decision: Decision;
  /** When luck played a part: the chance of the outcome the player got. */
  readonly chance: number | undefined;
  readonly alternatives: readonly Alternative[];
}

/** How far a decision moved the meters, all four together. */
export const weight = (change: Partial<Meters>) =>
  Object.values(change).reduce((sum, value) => sum + Math.abs(value), 0);

/**
 * When luck played a part in a choice's result (as when Linh weighs an offer, scene 3.4): the
 * chance of the result it had in this run. Undefined when there was only one possible result.
 */
export function luck(choice: Choice, context: ChoiceContext): number | undefined {
  const results = odds(choice, context);
  if (results.length < 2) return undefined;
  const { variant } = resolve(choice, context);
  return results.find((result) => result.variant === variant)?.probability;
}

/** The choice a decision made. */
export const choiceOf = (decision: Decision) =>
  stepOf(sceneById(decision.sceneId), decision.step).choices.find(
    (choice) => choice.id === decision.choiceId,
  ) as Choice;

/** The other choices of a decision, resolved as they would have been at that moment. */
export function alternatives(decision: Decision): Alternative[] {
  const step = stepOf(sceneById(decision.sceneId), decision.step);
  const before = decision.context.meters;
  return step.choices
    .filter((choice) => choice.id !== decision.choiceId)
    .map((choice) => {
      const resolved = resolve(choice, decision.context);
      return {
        choiceId: choice.id,
        label: choice.label,
        cost: resolved.cost,
        outcome: resolved.outcome,
        change: difference(before, applyDeltas(before, resolved.deltas)),
        chance: luck(choice, decision.context),
      };
    });
}

/**
 * The decisions that moved the meters most, biggest first: three by default. Those of one week
 * for the Friday retro, or of the whole run (`week` null) for the end-of-run report.
 */
export function keyMoments(state: RunState, week: number | null, count = 3): KeyMoment[] {
  return state.decisions
    .map((decision, index) => ({ decision, index }))
    .filter(({ decision }) => week === null || decision.week === week)
    .sort((a, b) => weight(b.decision.change) - weight(a.decision.change) || a.index - b.index)
    .slice(0, count)
    .map(({ decision, index }) => ({
      index,
      decision,
      chance: luck(choiceOf(decision), decision.context),
      alternatives: alternatives(decision),
    }));
}

export interface StyleProfile {
  readonly counts: Readonly<Record<Style, number>>;
  /** The style chosen most often. A tie goes to the style chosen most recently. */
  readonly top: Style;
}

/** The kinds of action chosen across the run, with no value judgement. */
export function styleProfile(state: RunState): StyleProfile {
  const counts: Record<Style, number> = { coach: 0, director: 0, shield: 0, driver: 0 };
  const last: Record<Style, number> = { coach: -1, director: -1, shield: -1, driver: -1 };
  state.decisions.forEach((decision, order) => {
    const { style } = choiceOf(decision);
    counts[style] += 1;
    last[style] = order;
  });
  const top = [...STYLES].sort((a, b) => counts[b] - counts[a] || last[b] - last[a])[0] as Style;
  return { counts, top };
}
