/**
 * How to play's hand rankings, strongest first, each with five example cards.
 * test/examples.test.ts checks each example against the evaluator, so the table can't drift.
 */
import { parseCards, type Card } from './cards.ts';
import type { Category } from './evaluate.ts';

export interface RankingExample {
  readonly category: Category;
  readonly name: string;
  readonly cards: readonly Card[];
}

const EXAMPLES: readonly [Category, string, string][] = [
  ['royal-flush', 'Royal flush', 'As Ks Qs Js Ts'],
  ['straight-flush', 'Straight flush', '9h 8h 7h 6h 5h'],
  ['four-of-a-kind', 'Four of a kind', 'Qc Qd Qh Qs 7d'],
  ['full-house', 'Full house', 'Ks Kh Kd 8c 8s'],
  ['flush', 'Flush', 'Ad Jd 9d 6d 3d'],
  ['straight', 'Straight', 'Ts 9h 8d 7c 6s'],
  ['three-of-a-kind', 'Three of a kind', '7s 7h 7d Kc 2s'],
  ['two-pair', 'Two pair', 'Jh Jc 4s 4d Ah'],
  ['pair', 'Pair', 'Ts Th Kd 6c 3h'],
  ['high-card', 'High card', 'Ac Qd 8s 5h 2c'],
];

export const RANKING_EXAMPLES: readonly RankingExample[] = EXAMPLES.map(
  ([category, name, cards]) => ({ category, name, cards: parseCards(cards) }),
);
