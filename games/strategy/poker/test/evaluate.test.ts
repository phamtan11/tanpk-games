import { describe, expect, it } from 'vitest';
import { cardCode, parseCards } from '../src/logic/cards.ts';
import {
  CATEGORIES,
  compare,
  describe as words,
  draws,
  evaluate,
  handWords,
  type Category,
} from '../src/logic/evaluate.ts';

const ev = (text: string) => evaluate(parseCards(text));
const best = (text: string) => ev(text).best.map(cardCode).join(' ');

describe('the ten hand rankings, from seven cards', () => {
  const cases: [Category, string, string, string][] = [
    ['royal-flush', 'Ah Kh Qh Jh Th 2c 3d', 'Royal flush', 'Ah Kh Qh Jh Th'],
    ['straight-flush', '9s 8s 7s 6s 5s Ks Ah', 'Straight flush, nine high', '9s 8s 7s 6s 5s'],
    ['four-of-a-kind', '9c 9d 9h 9s Ad Kc 2h', 'Four of a kind, nines', '9c 9d 9h 9s Ad'],
    ['full-house', 'Kc Kd Kh 8s 8d 2c 3h', 'Full house, kings full of eights', 'Kc Kd Kh 8s 8d'],
    ['flush', 'Ah Jh 8h 4h 2h Kc Qd', 'Flush, ace high', 'Ah Jh 8h 4h 2h'],
    ['straight', 'Jc Td 9h 8s 7c 2d 2h', 'Straight, jack high', 'Jc Td 9h 8s 7c'],
    ['three-of-a-kind', '7c 7d 7h As Kd 4c 2h', 'Three of a kind, sevens', '7c 7d 7h As Kd'],
    ['two-pair', 'Kc Kd 8h 8s Ad 4c 2h', 'Two pair, kings and eights', 'Kc Kd 8h 8s Ad'],
    ['pair', 'Qc Qd Ah 9s 7d 4c 2h', 'Pair of queens', 'Qc Qd Ah 9s 7d'],
    ['high-card', 'Ac Jd 9h 7s 5d 3c 2h', 'Ace high', 'Ac Jd 9h 7s 5d'],
  ];

  it.each(cases)('finds %s in %s', (category, cards, text, five) => {
    const e = ev(cards);
    expect(e.category).toBe(category);
    expect(words(e)).toBe(text);
    expect(e.best.map(cardCode).join(' ')).toBe(five);
  });

  it('ranks the categories in order', () => {
    const ranked = cases.map(([, cards]) => ev(cards));
    for (let i = 1; i < ranked.length; i++)
      expect(compare(ranked[i - 1]!, ranked[i]!)).toBeGreaterThan(0);
    expect(ranked.map((e) => e.category)).toEqual([...CATEGORIES].reverse());
  });

  it('works from five or six cards, and refuses fewer or more', () => {
    expect(ev('Ah Kh Qh Jh Th').category).toBe('royal-flush');
    expect(ev('2c 2d 5h 9s Jd Kc').category).toBe('pair');
    expect(() => ev('Ah Kh Qh Jh')).toThrow(RangeError);
    expect(() => ev('Ah Kh Qh Jh Th 9h 8h 7h')).toThrow(RangeError);
  });
});

describe('the ace in straights', () => {
  it('counts low in A-2-3-4-5, which is five high', () => {
    const e = ev('Ac 2d 3h 4s 5c Kd Qh');
    expect(e.category).toBe('straight');
    expect(words(e)).toBe('Straight, five high');
    expect(best('Ac 2d 3h 4s 5c Kd Qh')).toBe('5c 4s 3h 2d Ac');
    expect(compare(ev('2c 3d 4h 5s 6c Kd Qh'), e)).toBeGreaterThan(0);
  });

  it('makes a five-high straight flush', () => {
    expect(words(ev('Ad 2d 3d 4d 5d Kc Qh'))).toBe('Straight flush, five high');
  });

  it("doesn't wrap around from king to two", () => {
    expect(ev('Qc Kd Ah 2s 3c 8d 9h').category).toBe('high-card');
  });

  it('takes the highest of overlapping straights', () => {
    expect(words(ev('4c 5d 6h 7s 8c 9d Th'))).toBe('Straight, ten high');
  });
});

describe('ties and kickers', () => {
  it('breaks a tie on the kicker', () => {
    const aceKicker = ev('Kc Kd Ah 9s 7d 4c 2h');
    const queenKicker = ev('Kh Ks Qh 9c 7c 4d 2d');
    expect(compare(aceKicker, queenKicker)).toBeGreaterThan(0);
    expect(compare(queenKicker, aceKicker)).toBeLessThan(0);
  });

  it('ties when both play the board, whatever their own cards', () => {
    expect(compare(ev('As Ks Qs Js Ts 2c 3d'), ev('As Ks Qs Js Ts 4h 5h'))).toBe(0);
    expect(compare(ev('9c 9d 9h 9s Ad 2c 3h'), ev('9c 9d 9h 9s Ad 4d 5d'))).toBe(0);
  });

  it('compares a flush card by card', () => {
    expect(compare(ev('Ah Jh 8h 4h 3h Kc Qd'), ev('Ah Jh 8h 4h 2h Kc Qd'))).toBeGreaterThan(0);
  });

  it('compares two pair by the higher pair, then the lower, then the kicker', () => {
    expect(compare(ev('Kc Kd 8h 8s 2d 3c 4h'), ev('Qc Qd Jh Js Ad 3c 4h'))).toBeGreaterThan(0);
    expect(compare(ev('Kc Kd 9h 9s 2d 3c 4h'), ev('Kc Kd 8h 8s Ad 3c 4h'))).toBeGreaterThan(0);
    expect(compare(ev('Kc Kd 8h 8s Ad 3c 4h'), ev('Kc Kd 8h 8s Qd 3c 4h'))).toBeGreaterThan(0);
  });
});

describe('choosing the best five of seven', () => {
  it('takes the top two of three pairs, and the best kicker left, even from the third pair', () => {
    expect(best('Kc Kd 8h 8s 6d 6c Qh')).toBe('Kc Kd 8h 8s Qh');
    expect(best('Kc Kd 8h 8s Qd Qc 2h')).toBe('Kc Kd Qd Qc 8h');
  });

  it('makes a full house from two sets of three', () => {
    expect(words(ev('8c 8d 8h Ks Kd Kc 2h'))).toBe('Full house, kings full of eights');
  });

  it('takes the five highest cards of a six-card flush', () => {
    expect(best('Ah Jh 8h 4h 3h 2h Kc')).toBe('Ah Jh 8h 4h 3h');
  });

  it('prefers a straight flush to a higher flush', () => {
    expect(ev('Ah 9h 8h 7h 6h 5h Kc').category).toBe('straight-flush');
  });

  it('keeps the highest kicker beside four of a kind', () => {
    expect(best('9c 9d 9h 9s 2d Kc Qh')).toBe('9c 9d 9h 9s Kc');
  });
});

describe('draws and the hand in words', () => {
  const cards = parseCards;

  it('names the two cards before the flop', () => {
    expect(handWords(cards('Ah Qh'), [])).toBe('Ace and queen, suited');
    expect(handWords(cards('9c Kd'), [])).toBe('King and nine');
    expect(handWords(cards('8c 8d'), [])).toBe('Pair of eights');
    expect(handWords([], [])).toBe('');
  });

  it('adds a flush draw, as in the prototype hand', () => {
    expect(handWords(cards('Ah Qh'), cards('Kh 8h 4c'))).toBe('Ace high, with a flush draw');
    expect(handWords(cards('Ah Qh'), cards('Kh 8h 4c 2s'))).toBe('Ace high, with a flush draw');
    expect(handWords(cards('Ah Qh'), cards('Kh 8h 4c 2s Jh'))).toBe('Flush, ace high');
  });

  it('tells open-ended straight draws from inside ones', () => {
    expect(draws(cards('9c 8d'), cards('7h 6s 2c'))).toEqual(['open-ended straight draw']);
    expect(draws(cards('9c 8d'), cards('6h 5s 2c'))).toEqual(['inside straight draw']);
    expect(draws(cards('Ac Kd'), cards('Qh Js 2c'))).toEqual(['inside straight draw']);
    expect(draws(cards('Ac 2d'), cards('3h 4s 9c'))).toEqual(['inside straight draw']);
    expect(handWords(cards('9h 8h'), cards('7h 6s 2h'))).toBe(
      'Nine high, with a flush draw and an open-ended straight draw',
    );
  });

  it('names no draw that is only on the board, after the river, or once the hand is made', () => {
    expect(draws(cards('Ac Kc'), cards('9h 8s 7d 6c'))).toEqual([]);
    expect(draws(cards('2c 3c'), cards('Kh Qh Jh 9h'))).toEqual([]);
    expect(draws(cards('9c 8d'), cards('7h 6s 2c 3d Kh'))).toEqual([]);
    expect(draws(cards('9c 8d'), cards('7h 6s 5c'))).toEqual([]);
    expect(draws(cards('9c 8d'), [])).toEqual([]);
  });
});
