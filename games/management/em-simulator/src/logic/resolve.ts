/**
 * What a choice costs and does in a given run: its variant for these traits and flags, then
 * the Monday focus. The same context always resolves the same way, chance included.
 */
import { createRng } from '@tanpk-games/platform';
import { METERS, type Choice, type Effects, type FocusId, type Meters } from '../content/types.ts';
import { chanceOf, holds, type Facts } from './conditions.ts';

/** Everything a choice's resolution depends on. Kept with each decision for the retro. */
export interface ChoiceContext extends Facts {
  readonly seed: number;
  readonly sceneId: string;
  readonly focus: FocusId | null;
}

export interface Resolved {
  readonly choice: Choice;
  /** The variant that applied, as an index into `choice.variants`, or -1 for none. */
  readonly variant: number;
  /** Energy, after the Monday focus. */
  readonly cost: number;
  readonly effects: Effects;
  readonly outcome: string;
  /** Meter changes after the Monday focus, before clamping. */
  readonly deltas: Partial<Meters>;
}

/** "Push for the date" makes Delivery gains and Morale losses this much larger. */
export const PUSH_FACTOR = 1.5;

const scale = (value: number) => Math.sign(value) * Math.round(Math.abs(value) * PUSH_FACTOR);

export function focusCost(choice: Choice, base: number, focus: FocusId | null): number {
  const acts = choice.acts ?? [];
  let cost = base;
  if (focus === 'one-to-ones' && acts.includes('one-to-one')) cost -= 1;
  if (focus === 'focus-time' && acts.includes('focus')) cost -= 1;
  if (focus === 'focus-time' && acts.includes('stakeholder')) cost += 1;
  return Math.max(0, cost);
}

export function focusDeltas(meters: Partial<Meters>, focus: FocusId | null): Partial<Meters> {
  const out: Partial<Meters> = {};
  for (const meter of METERS) {
    const value = meters[meter];
    if (value === undefined) continue;
    const pushed =
      focus === 'push' &&
      ((meter === 'delivery' && value > 0) || (meter === 'morale' && value < 0));
    out[meter] = pushed ? scale(value) : value;
  }
  return out;
}

export function resolve(choice: Choice, context: ChoiceContext): Resolved {
  // One random stream per scene and choice: a replay, or the retro's "what if", sees the
  // same luck as the run did.
  const rng = createRng(`${context.seed}/${context.sceneId}/${choice.id}`);
  const index = choice.variants?.findIndex((v) => holds(v.when, context, rng)) ?? -1;
  const variant = choice.variants?.[index];
  const effects = variant?.effects ?? choice.effects;
  return {
    choice,
    variant: index,
    cost: focusCost(choice, variant?.cost ?? choice.cost, context.focus),
    effects,
    outcome: variant?.outcome ?? choice.outcome,
    deltas: focusDeltas(effects.meters, context.focus),
  };
}

export const clampMeter = (value: number) => Math.min(100, Math.max(0, value));

/** The meters after the changes, each kept within 0–100. */
export function applyDeltas(meters: Meters, deltas: Partial<Meters>): Meters {
  const out = { ...meters };
  for (const meter of METERS) out[meter] = clampMeter(meters[meter] + (deltas[meter] ?? 0));
  return out;
}

/** How much each meter actually moved, leaving out the ones that didn't. */
export function difference(before: Meters, after: Meters): Partial<Meters> {
  const out: Partial<Meters> = {};
  for (const meter of METERS) {
    if (after[meter] !== before[meter]) out[meter] = after[meter] - before[meter];
  }
  return out;
}

export interface Odds {
  /** An index into `choice.variants`, or -1 for the choice's own outcome. */
  readonly variant: number;
  readonly probability: number;
}

/**
 * What a choice can lead to in this run, and how likely each result is: one result with
 * probability 1, unless luck plays a part (a variant with `chance`). Variants are tried in
 * order, so each one's probability is that it holds and none before it did.
 */
export function odds(choice: Choice, facts: Facts): Odds[] {
  const out: Odds[] = [];
  let left = 1;
  (choice.variants ?? []).forEach((variant, index) => {
    const probability = left * chanceOf(variant.when, facts);
    if (probability > 0) out.push({ variant: index, probability });
    left -= probability;
  });
  if (left > 1e-9) out.push({ variant: -1, probability: left });
  return out;
}
