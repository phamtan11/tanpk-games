/** Evaluating content conditions against the run so far. */
import type { Rng } from '@tanpk-games/platform';
import type { Flag } from '../content/flags.ts';
import type { Condition, Meters, Traits } from '../content/types.ts';

export type Flags = Readonly<Partial<Record<Flag, number>>>;

/** What a condition can look at. */
export interface Facts {
  readonly traits: Traits;
  readonly flags: Flags;
  readonly meters: Meters;
}

/**
 * Whether the condition holds. `chance` draws from `rng`, so the same seed gives the same
 * answer; a condition with `chance` but no `rng` is a content error.
 */
export function holds(condition: Condition, facts: Facts, rng?: Rng): boolean {
  if ('all' in condition) return condition.all.every((c) => holds(c, facts, rng));
  if ('any' in condition) return condition.any.some((c) => holds(c, facts, rng));
  if ('not' in condition) return !holds(condition.not, facts, rng);
  if ('flag' in condition) return (facts.flags[condition.flag] ?? 0) >= (condition.atLeast ?? 1);
  if ('trait' in condition) {
    const [person, value] = condition.trait.split(':') as [keyof Traits, string];
    return facts.traits[person] === value;
  }
  if ('meter' in condition) {
    const value = facts.meters[condition.meter];
    return value >= (condition.atLeast ?? -Infinity) && value < (condition.below ?? Infinity);
  }
  if (!rng) throw new Error('A chance condition needs a seeded random number');
  return rng.next() < condition.chance;
}

/** Every flag a condition looks at. */
export function flagsIn(condition: Condition): Flag[] {
  if ('all' in condition) return condition.all.flatMap(flagsIn);
  if ('any' in condition) return condition.any.flatMap(flagsIn);
  if ('not' in condition) return flagsIn(condition.not);
  if ('flag' in condition) return [condition.flag];
  return [];
}

/** Whether a condition uses chance anywhere. */
export function usesChance(condition: Condition): boolean {
  if ('all' in condition) return condition.all.some(usesChance);
  if ('any' in condition) return condition.any.some(usesChance);
  if ('not' in condition) return usesChance(condition.not);
  return 'chance' in condition;
}

/**
 * The chance that a condition holds in this run. Every `chance` in it is a draw of its own, so
 * the parts are independent and their chances multiply.
 */
export function chanceOf(condition: Condition, facts: Facts): number {
  if ('all' in condition) return condition.all.reduce((p, c) => p * chanceOf(c, facts), 1);
  if ('any' in condition) {
    return 1 - condition.any.reduce((p, c) => p * (1 - chanceOf(c, facts)), 1);
  }
  if ('not' in condition) return 1 - chanceOf(condition.not, facts);
  if ('chance' in condition) return condition.chance;
  return holds(condition, facts) ? 1 : 0;
}
