/**
 * Whether advice held up. Each option is worth something to the kingdom once the hidden fact is
 * known: its known, uncertain and later effects together, on one scale. The advice held up if
 * it backed the best option, didn't if it backed the worst, and was mixed in between.
 */
import type { CouncilEvent, Effects, Option } from '../content/types.ts';

/** What one unit of each change is worth, roughly: 100 crowns is 10, a month of food is 12. */
export const WEIGHTS = {
  gold: 0.1,
  food: 12,
  military: 1.2,
  happiness: 1.5,
  stability: 2,
  relation: 0.5,
  threat: -6,
  trade: 10,
} as const;

const total = (record: Partial<Record<string, number>> | undefined) =>
  Object.values(record ?? {}).reduce<number>((sum, value) => sum + (value ?? 0), 0);

export function worth(effects: Effects | undefined): number {
  if (!effects) return 0;
  const trades = Object.values(effects.trade ?? {});
  return (
    (effects.gold ?? 0) * WEIGHTS.gold +
    (effects.food ?? 0) * WEIGHTS.food +
    (effects.military ?? 0) * WEIGHTS.military +
    (effects.happiness ?? 0) * WEIGHTS.happiness +
    (effects.stability ?? 0) * WEIGHTS.stability +
    total(effects.relations) * WEIGHTS.relation +
    total(effects.threats) * WEIGHTS.threat +
    trades.reduce((sum, open) => sum + (open ? WEIGHTS.trade : -WEIGHTS.trade), 0)
  );
}

/** An option's worth once the fact is known. */
export const optionWorth = (option: Option, fact: boolean) =>
  worth(option.now) + worth(option.later?.effects) + worth(fact ? option.ifTrue : option.ifFalse);

export type Verdict = 'right' | 'mixed' | 'wrong';

/** How an option turned out against the others: the best, the worst, or in between. */
export function verdict(event: CouncilEvent, optionId: string, fact: boolean): Verdict {
  const values = event.options.map((option) => optionWorth(option, fact));
  const option = event.options.find((o) => o.id === optionId);
  if (!option) throw new Error(`Event "${event.id}" has no option "${optionId}"`);
  const value = optionWorth(option, fact);
  if (value >= Math.max(...values)) return 'right';
  if (value <= Math.min(...values)) return 'wrong';
  return 'mixed';
}

/** The best option once the fact is known: the first, if two are worth the same. */
export function bestOption(event: CouncilEvent, fact: boolean): Option {
  return event.options.reduce((best, option) =>
    optionWorth(option, fact) > optionWorth(best, fact) ? option : best,
  );
}
