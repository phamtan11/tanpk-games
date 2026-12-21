/**
 * What the Friday retro and the end-of-run report show: the decisions that moved the meters
 * most, what the other choices would have done, and the style profile.
 */
import { STYLES, type Choice, type Meters, type Style } from '../content/types.ts';
import { applyDeltas, difference, resolve } from './resolve.ts';
import { sceneById, stepOf, type Decision, type RunState } from './run.ts';

export interface Alternative {
  readonly choiceId: string;
  readonly label: string;
  readonly cost: number;
  readonly outcome: string;
  /** How much each meter would have moved. */
  readonly change: Partial<Meters>;
}

export interface KeyMoment {
  readonly decision: Decision;
  readonly alternatives: readonly Alternative[];
}

/** How far a decision moved the meters, all four together. */
export const weight = (change: Partial<Meters>) =>
  Object.values(change).reduce((sum, value) => sum + Math.abs(value), 0);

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
      };
    });
}

/** The week's decisions that moved the meters most, biggest first: three by default. */
export function keyMoments(state: RunState, week: number, count = 3): KeyMoment[] {
  return state.decisions
    .filter((decision) => decision.week === week)
    .map((decision, order) => ({ decision, order }))
    .sort((a, b) => weight(b.decision.change) - weight(a.decision.change) || a.order - b.order)
    .slice(0, count)
    .map(({ decision }) => ({ decision, alternatives: alternatives(decision) }));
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
    const step = stepOf(sceneById(decision.sceneId), decision.step);
    const { style } = step.choices.find((c) => c.id === decision.choiceId) as Choice;
    counts[style] += 1;
    last[style] = order;
  });
  const top = [...STYLES].sort((a, b) => counts[b] - counts[a] || last[b] - last[a])[0] as Style;
  return { counts, top };
}
