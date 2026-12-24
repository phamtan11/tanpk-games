/**
 * Hand rankings: the best five of five to seven cards, compared by structured ranks, never by
 * strings (spec §14). Also the hand in words, and the draws named under your cards.
 */
import { capitalise, rankName, type Card, type Rank } from './cards.ts';

export const CATEGORIES = [
  'high-card',
  'pair',
  'two-pair',
  'three-of-a-kind',
  'straight',
  'flush',
  'full-house',
  'four-of-a-kind',
  'straight-flush',
  'royal-flush',
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Evaluation {
  readonly category: Category;
  /** The category's index, then the tie-breakers in order. Compare with `compare`. */
  readonly ranks: readonly number[];
  /** The five cards that make the hand. */
  readonly best: readonly Card[];
}

const ACE_LOW = 1;
const bit = (rank: number): number => 1 << rank;

/** A bit for each rank present, with the ace also counted as 1 for A-2-3-4-5. */
function rankMask(cards: readonly Card[]): number {
  let mask = 0;
  for (const card of cards) mask |= bit(card.rank) | (card.rank === 14 ? bit(ACE_LOW) : 0);
  return mask;
}

/** The highest rank of a straight in the mask, or 0. A-2-3-4-5 is five high. */
function straightHigh(mask: number): number {
  for (let high = 14; high >= 5; high--) {
    const run = 0b11111 << (high - 4);
    if ((mask & run) === run) return high;
  }
  return 0;
}

/** The five cards of the straight ending at `high`, taken from cards sorted high to low. */
function straightCards(sorted: readonly Card[], high: number): Card[] {
  const out: Card[] = [];
  for (let r = high; r > high - 5; r--) {
    const rank = r === ACE_LOW ? 14 : r;
    out.push(sorted.find((c) => c.rank === rank)!);
  }
  return out;
}

const make = (category: Category, tie: readonly number[], best: readonly Card[]): Evaluation => ({
  category,
  ranks: [CATEGORIES.indexOf(category), ...tie],
  best,
});

/** The best hand from 5 to 7 cards. */
export function evaluate(cards: readonly Card[]): Evaluation {
  if (cards.length < 5 || cards.length > 7) {
    throw new RangeError(`evaluate: expected 5 to 7 cards, got ${cards.length}`);
  }
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);

  let flush: Card[] | undefined;
  for (const suit of ['spades', 'hearts', 'diamonds', 'clubs'] as const) {
    const suited = sorted.filter((c) => c.suit === suit);
    if (suited.length >= 5) flush = suited;
  }
  if (flush) {
    const high = straightHigh(rankMask(flush));
    if (high) {
      return make(
        high === 14 ? 'royal-flush' : 'straight-flush',
        [high],
        straightCards(flush, high),
      );
    }
  }

  // Groups of the same rank, largest first, then highest.
  const byRank = new Map<Rank, Card[]>();
  for (const card of sorted) byRank.set(card.rank, [...(byRank.get(card.rank) ?? []), card]);
  const groups = [...byRank.values()].sort(
    (a, b) => b.length - a.length || b[0]!.rank - a[0]!.rank,
  );
  const [first, second] = [groups[0]!, groups[1]];
  const kickers = (used: readonly Card[], n: number): Card[] =>
    sorted.filter((c) => !used.includes(c)).slice(0, n);
  const ranksOf = (cs: readonly Card[]): number[] => cs.map((c) => c.rank);

  if (first.length === 4) {
    const kick = kickers(first, 1);
    return make('four-of-a-kind', [first[0]!.rank, ...ranksOf(kick)], [...first, ...kick]);
  }
  if (first.length === 3 && second && second.length >= 2) {
    const pair = second.slice(0, 2);
    return make('full-house', [first[0]!.rank, pair[0]!.rank], [...first, ...pair]);
  }
  if (flush) {
    const best = flush.slice(0, 5);
    return make('flush', ranksOf(best), best);
  }
  const high = straightHigh(rankMask(sorted));
  if (high) return make('straight', [high], straightCards(sorted, high));
  if (first.length === 3) {
    const kick = kickers(first, 2);
    return make('three-of-a-kind', [first[0]!.rank, ...ranksOf(kick)], [...first, ...kick]);
  }
  if (first.length === 2 && second?.length === 2) {
    const pairs = [...first, ...second];
    const kick = kickers(pairs, 1);
    return make(
      'two-pair',
      [first[0]!.rank, second[0]!.rank, ...ranksOf(kick)],
      [...pairs, ...kick],
    );
  }
  if (first.length === 2) {
    const kick = kickers(first, 3);
    return make('pair', [first[0]!.rank, ...ranksOf(kick)], [...first, ...kick]);
  }
  const best = sorted.slice(0, 5);
  return make('high-card', ranksOf(best), best);
}

/** Positive if `a` wins, negative if `b` wins, 0 for a tie. */
export function compare(a: Evaluation, b: Evaluation): number {
  const n = Math.max(a.ranks.length, b.ranks.length);
  for (let i = 0; i < n; i++) {
    const d = (a.ranks[i] ?? 0) - (b.ranks[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

const name = (rank: number, plural = false): string => rankName(rank as Rank, plural);

/** The hand in words: "Pair of kings", "Flush, ace high", "Full house, kings full of eights". */
export function describe(e: Evaluation): string {
  const [, a = 0, b = 0] = e.ranks;
  switch (e.category) {
    case 'royal-flush':
      return 'Royal flush';
    case 'straight-flush':
      return `Straight flush, ${name(a)} high`;
    case 'four-of-a-kind':
      return `Four of a kind, ${name(a, true)}`;
    case 'full-house':
      return `Full house, ${name(a, true)} full of ${name(b, true)}`;
    case 'flush':
      return `Flush, ${name(a)} high`;
    case 'straight':
      return `Straight, ${name(a)} high`;
    case 'three-of-a-kind':
      return `Three of a kind, ${name(a, true)}`;
    case 'two-pair':
      return `Two pair, ${name(a, true)} and ${name(b, true)}`;
    case 'pair':
      return `Pair of ${name(a, true)}`;
    case 'high-card':
      return capitalise(`${name(a)} high`);
  }
}

export type Draw = 'flush draw' | 'open-ended straight draw' | 'inside straight draw';

/**
 * The draws your two cards give you on the flop or the turn: four to a flush, or a straight that
 * one rank (inside) or either of two ranks (open-ended) would complete. A draw must use one of
 * your cards, and isn't named once the hand is already a straight or better.
 */
export function draws(hole: readonly Card[], board: readonly Card[]): Draw[] {
  if (board.length < 3 || board.length > 4) return [];
  const all = [...hole, ...board];
  if (evaluate(all).ranks[0]! >= CATEGORIES.indexOf('straight')) return [];
  const out: Draw[] = [];
  for (const suit of ['spades', 'hearts', 'diamonds', 'clubs'] as const) {
    const count = all.filter((c) => c.suit === suit).length;
    if (count === 4 && hole.some((c) => c.suit === suit)) out.push('flush draw');
  }
  const mask = rankMask(all);
  const boardMask = rankMask(board);
  let completing = 0;
  for (let rank = 2; rank <= 14; rank++) {
    const add = bit(rank) | (rank === 14 ? bit(ACE_LOW) : 0);
    if (straightHigh(mask | add) && !straightHigh(boardMask | add)) completing++;
  }
  if (completing >= 2) out.push('open-ended straight draw');
  else if (completing === 1) out.push('inside straight draw');
  return out;
}

/**
 * What the player holds, in words, as shown under their cards: "Ace and queen, suited" before
 * the flop, then "Pair of kings" or "Ace high, with a flush draw".
 */
export function handWords(hole: readonly Card[], board: readonly Card[]): string {
  const [a, b] = [...hole].sort((x, y) => y.rank - x.rank);
  if (!a || !b) return '';
  if (board.length === 0) {
    if (a.rank === b.rank) return `Pair of ${rankName(a.rank, true)}`;
    const suited = a.suit === b.suit ? ', suited' : '';
    return capitalise(`${rankName(a.rank)} and ${rankName(b.rank)}${suited}`);
  }
  const words = describe(evaluate([...hole, ...board]));
  const found = draws(hole, board);
  if (found.length === 0) return words;
  const article = (d: Draw) => (d.startsWith('open') || d.startsWith('inside') ? 'an' : 'a');
  return `${words}, with ${found.map((d) => `${article(d)} ${d}`).join(' and ')}`;
}
