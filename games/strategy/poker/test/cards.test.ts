import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import {
  cardCode,
  cardName,
  cryptoRng,
  newDeck,
  parseCards,
  rankName,
  type RandomSource,
} from '../src/logic/cards.ts';

const codes = (cards: { rank: number; suit: string }[]) =>
  cards.map((c) => cardCode(c as never)).join(' ');

describe('the deck', () => {
  it('has 52 different cards', () => {
    const deck = newDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map(cardCode)).size).toBe(52);
  });

  it('keeps every card through a shuffle, crypto or seeded', () => {
    for (const rng of [cryptoRng(), createRng(7)]) {
      const shuffled = rng.shuffle(newDeck());
      expect(shuffled).toHaveLength(52);
      expect(new Set(shuffled.map(cardCode))).toEqual(new Set(newDeck().map(cardCode)));
    }
  });

  it('is shuffled the same way from the same seed, for tests', () => {
    expect(codes(createRng(42).shuffle(newDeck()))).toBe(codes(createRng(42).shuffle(newDeck())));
  });
});

describe('card codes and names', () => {
  it('reads and writes codes, with T or 10 for a ten', () => {
    expect(codes(parseCards('Ah kd 10c Ts 2s'))).toBe('Ah Kd Tc Ts 2s');
    expect(parseCards('  ')).toEqual([]);
    expect(() => parseCards('Ax')).toThrow(SyntaxError);
    expect(() => parseCards('1h')).toThrow(SyntaxError);
  });

  it('names a card as a screen reader says it', () => {
    expect(parseCards('Ah Tc 8d Qs').map(cardName)).toEqual([
      'Ace of hearts',
      'Ten of clubs',
      'Eight of diamonds',
      'Queen of spades',
    ]);
    expect(rankName(6, true)).toBe('sixes');
  });
});

describe('the crypto random source', () => {
  /** A source that returns the given words in turn. */
  const scripted = (words: number[]): RandomSource => ({
    getRandomValues: ((array: Uint32Array) => {
      array[0] = words.shift() ?? 0;
      return array;
    }) as RandomSource['getRandomValues'],
  });

  it('rejects words past the last whole range, so every result is equally likely', () => {
    // For a range of 3, words from 4294967295 down to 4294967295 - (2^32 mod 3) + 1 are
    // rejected: 2^32 mod 3 is 1, so only the very last word is.
    const rng = cryptoRng(scripted([4294967295, 5]));
    expect(rng.int(0, 2)).toBe(2);
  });

  it('gives integers in range and floats in [0, 1)', () => {
    const rng = cryptoRng();
    for (let i = 0; i < 1000; i++) {
      const n = rng.int(3, 7);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(7);
      const x = rng.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    expect(cryptoRng(scripted([2147483648])).next()).toBe(0.5);
  });

  it('refuses a range that is not whole numbers, low to high', () => {
    const rng = cryptoRng();
    expect(() => rng.int(5, 4)).toThrow(RangeError);
    expect(() => rng.int(0.5, 4)).toThrow(RangeError);
  });

  it('picks every card about as often as any other', () => {
    const rng = cryptoRng();
    const counts = new Array<number>(52).fill(0);
    for (let i = 0; i < 52_000; i++) counts[rng.int(0, 51)]! += 1;
    // Expected 1,000 each; 5 standard deviations is about 156.
    for (const count of counts) expect(Math.abs(count - 1000)).toBeLessThan(160);
  });
});
