/**
 * How strong a hand is, as an opponent judges it (docs/poker-concept.md, Difficulty):
 * a starting-hand table before the flop, the made hand alone at Easy, and after the flop at
 * Normal and Hard a simulation of the deals still possible against the players still in.
 */
import type { Rng } from '@tanpk-games/platform';
import { newDeck, sameCard, type Card } from '../cards.ts';
import { CATEGORIES, compare, evaluate } from '../evaluate.ts';

/**
 * Bill Chen's starting-hand score, kept unrounded, with the high card then the low card as
 * tie-breakers so that every kind of starting hand has its own place.
 */
function chen(high: number, low: number, suited: boolean): number {
  const points = (rank: number) =>
    rank === 14 ? 10 : rank === 13 ? 8 : rank === 12 ? 7 : rank === 11 ? 6 : rank / 2;
  const tie = high / 100 + low / 10_000;
  if (high === low) return Math.max(5, 2 * points(high)) + tie;
  const gap = high - low - 1;
  const penalty = gap === 0 ? 0 : gap === 1 ? 1 : gap === 2 ? 2 : gap === 3 ? 4 : 5;
  let score = points(high) + (suited ? 2 : 0) - penalty;
  if (gap <= 1 && high < 12) score += 1;
  return score + tie;
}

const key = (high: number, low: number, suited: boolean) => high * 100 + low * 2 + (suited ? 1 : 0);

/**
 * Each of the 169 kinds of starting hand, as the share of the 1,326 possible deals it beats
 * on the Chen score: a dealt hand's strength is spread evenly between 0 and 1.
 */
const STARTING: ReadonlyMap<number, number> = (() => {
  const kinds: { key: number; score: number; combos: number }[] = [];
  for (let high = 2; high <= 14; high++) {
    for (let low = 2; low <= high; low++) {
      if (high === low)
        kinds.push({ key: key(high, low, false), score: chen(high, low, false), combos: 6 });
      else {
        kinds.push({ key: key(high, low, true), score: chen(high, low, true), combos: 4 });
        kinds.push({ key: key(high, low, false), score: chen(high, low, false), combos: 12 });
      }
    }
  }
  kinds.sort((a, b) => a.score - b.score);
  const table = new Map<number, number>();
  let below = 0;
  for (const kind of kinds) {
    table.set(kind.key, (below + kind.combos / 2) / 1326);
    below += kind.combos;
  }
  return table;
})();

/** Before the flop: the share of starting hands this one is better than, from 0 to 1. */
export function startingStrength(hole: readonly Card[]): number {
  const [a, b] = hole;
  if (!a || !b) throw new RangeError('startingStrength: expected two cards');
  const high = Math.max(a.rank, b.rank);
  const low = Math.min(a.rank, b.rank);
  return STARTING.get(key(high, low, high !== low && a.suit === b.suit))!;
}

const MADE: Record<(typeof CATEGORIES)[number], number> = {
  'high-card': 0.15,
  pair: 0.45,
  'two-pair': 0.75,
  'three-of-a-kind': 0.82,
  straight: 0.88,
  flush: 0.91,
  'full-house': 0.96,
  'four-of-a-kind': 0.99,
  'straight-flush': 1,
  'royal-flush': 1,
};

/**
 * Easy's judgement after the flop: the made hand alone, on the scale of the chance to beat one
 * other hand. It doesn't notice draws, or that a pair might be on the board for everyone.
 */
export function madeStrength(hole: readonly Card[], board: readonly Card[]): number {
  const hand = evaluate([...hole, ...board]);
  const base = MADE[hand.category];
  const top = hand.ranks[1]!;
  if (hand.category === 'high-card') return base + (0.15 * (top - 2)) / 12;
  if (hand.category === 'pair') return base + (0.25 * (top - 2)) / 12;
  return base;
}

export interface Simulated {
  /** The share of the pot it would win on average: ties count as a share. */
  readonly equity: number;
  /** Deals simulated: fewer than asked when time ran out. */
  readonly deals: number;
}

/**
 * The longest a simulation may run, in milliseconds, so a decision stays under 50 ms with room
 * for a pause (docs/poker-concept.md, Tech).
 */
export const SIMULATION_BUDGET = 30;

/**
 * Deals the rest of the board and the other players' cards at random, `deals` times, and counts
 * how often these two cards win. It knows nothing of the others' cards: each unseen card is as
 * likely as any other, except that `floors` can narrow each opponent's starting hands to those at
 * least that strong (Hard, from how they played before the flop). Stops early once `clock`
 * passes the time budget.
 */
export function simulate(
  hole: readonly Card[],
  board: readonly Card[],
  opponents: number,
  deals: number,
  rng: Rng,
  clock: () => number = () => performance.now(),
  floors: readonly number[] = [],
): Simulated {
  if (opponents < 1) return { equity: 1, deals: 0 };
  const seen = [...hole, ...board];
  const pool = newDeck().filter((c) => !seen.some((s) => sameCard(s, c)));
  const toCome = 5 - board.length;
  const draw = 2 * opponents + toCome;
  const started = clock();
  let won = 0;
  let n = 0;
  for (; n < deals; n++) {
    if (n > 0 && n % 10 === 0 && clock() - started > SIMULATION_BUDGET) break;
    for (let i = 0; i < draw; i++) {
      const j = rng.int(i, pool.length - 1);
      [pool[i], pool[j]] = [pool[j]!, pool[i]!];
    }
    // Deal again, a few times at most, the cards of an opponent below its floor.
    for (let o = 0; o < opponents; o++) {
      const floor = floors[o] ?? 0;
      for (let tries = 0; tries < 12 && floor > 0; tries++) {
        if (startingStrength([pool[2 * o]!, pool[2 * o + 1]!]) >= floor) break;
        for (const slot of [2 * o, 2 * o + 1]) {
          const j = rng.int(draw, pool.length - 1);
          [pool[slot], pool[j]] = [pool[j]!, pool[slot]!];
        }
      }
    }
    const full = [...board, ...pool.slice(2 * opponents, draw)];
    const mine = evaluate([...hole, ...full]);
    let ties = 1;
    let lost = false;
    for (let o = 0; o < opponents && !lost; o++) {
      const theirs = evaluate([pool[2 * o]!, pool[2 * o + 1]!, ...full]);
      const c = compare(theirs, mine);
      if (c > 0) lost = true;
      else if (c === 0) ties++;
    }
    if (!lost) won += 1 / ties;
  }
  return { equity: n ? won / n : 0, deals: n };
}

/**
 * The chance against several players, turned into the chance against one: an equity of 0.25
 * against three players is about as strong as 0.63 against one. It lets one threshold work for
 * any number of players.
 */
export const againstOne = (equity: number, opponents: number): number =>
  opponents <= 1 ? equity : equity ** (1 / opponents);

const STRAIGHT = CATEGORIES.indexOf('straight');

/**
 * The cards still unseen that would give you a straight or better, on the flop or the turn, when
 * you don't have one yet. A card that only improves the board as much as your hand doesn't count.
 */
export function outs(hole: readonly Card[], board: readonly Card[]): number {
  if (board.length < 3 || board.length > 4) return 0;
  const now = evaluate([...hole, ...board]);
  if (now.ranks[0]! >= STRAIGHT) return 0;
  const seen = [...hole, ...board];
  let count = 0;
  for (const card of newDeck()) {
    if (seen.some((s) => sameCard(s, card))) continue;
    const next = evaluate([...hole, ...board, card]);
    if (next.ranks[0]! < STRAIGHT) continue;
    const boardOnly = board.length === 4 ? evaluate([...board, card]) : null;
    if (boardOnly && compare(next, boardOnly) <= 0) continue;
    count++;
  }
  return count;
}

/**
 * The chance that one of `outs` cards comes by the river: about 35% for a flush draw's nine outs
 * on the flop, and 20% on the turn.
 */
export function drawChance(outCount: number, board: readonly Card[]): number {
  const unseen = 52 - 2 - board.length;
  if (board.length === 4) return outCount / unseen;
  if (board.length !== 3) return 0;
  const miss = ((unseen - outCount) / unseen) * ((unseen - 1 - outCount) / (unseen - 1));
  return 1 - miss;
}
