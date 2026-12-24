/**
 * Cards, the deck, and the random source that shuffles it in play.
 * docs/poker-concept.md, Tech: the shuffle is passed in, so tests can fix it.
 */
import type { Rng } from '@tanpk-games/platform';

export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
export type Suit = (typeof SUITS)[number];

export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;
export const RANKS: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export interface Card {
  readonly rank: Rank;
  readonly suit: Suit;
}

/** The 52 cards, in suit then rank order. */
export function newDeck(): Card[] {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));
}

export const sameCard = (a: Card, b: Card): boolean => a.rank === b.rank && a.suit === b.suit;

const RANK_CODES = '23456789TJQKA';
const SUIT_CODES: Record<string, Suit> = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' };

/** A short code, as in tests and logs: "Ah", "Td", "2c". */
export const cardCode = (card: Card): string => `${RANK_CODES[card.rank - 2]}${card.suit[0]}`;

/** Reads codes such as "Ah Kd 10c 2s" (T or 10 for a ten). Throws on anything else. */
export function parseCards(text: string): Card[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((code) => {
      const match = /^(10|[2-9TJQKA])([shdc])$/i.exec(code);
      if (!match) throw new SyntaxError(`Not a card: ${code}`);
      const r = match[1]!.toUpperCase();
      const rank = (r === '10' ? 10 : RANK_CODES.indexOf(r) + 2) as Rank;
      return { rank, suit: SUIT_CODES[match[2]!.toLowerCase()]! };
    });
}

const RANK_WORDS: Record<Rank, readonly [string, string]> = {
  2: ['two', 'twos'],
  3: ['three', 'threes'],
  4: ['four', 'fours'],
  5: ['five', 'fives'],
  6: ['six', 'sixes'],
  7: ['seven', 'sevens'],
  8: ['eight', 'eights'],
  9: ['nine', 'nines'],
  10: ['ten', 'tens'],
  11: ['jack', 'jacks'],
  12: ['queen', 'queens'],
  13: ['king', 'kings'],
  14: ['ace', 'aces'],
};

/** "king", or "kings" when plural. Lower case: callers capitalise a sentence's first word. */
export const rankName = (rank: Rank, plural = false): string => RANK_WORDS[rank][plural ? 1 : 0];

export const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** "Ace of hearts": how a screen reader hears a card. */
export const cardName = (card: Card): string =>
  capitalise(`${rankName(card.rank)} of ${card.suit}`);

/** Where crypto.getRandomValues comes from: the browser's, or Node's in tests. */
export type RandomSource = Pick<Crypto, 'getRandomValues'>;

/**
 * The random source for play. Integers use rejection sampling, so no card is more likely than
 * another; Math.random is never used.
 */
export function cryptoRng(source: RandomSource = globalThis.crypto): Rng {
  const word = new Uint32Array(1);
  const uint32 = (): number => source.getRandomValues(word)[0]!;
  const next = (): number => uint32() / 4294967296;
  const int = (min: number, max: number): number => {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`int(${min}, ${max}): expected integers with min <= max`);
    }
    const range = max - min + 1;
    const limit = Math.floor(4294967296 / range) * range;
    let x = uint32();
    while (x >= limit) x = uint32();
    return min + (x % range);
  };
  const shuffle = <T>(items: readonly T[]): T[] => {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  };
  return { next, int, shuffle };
}
