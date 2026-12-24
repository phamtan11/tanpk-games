import { describe, expect, it } from 'vitest';
import { newDeck } from '../src/logic/cards.ts';
import { describe as words } from '../src/logic/evaluate.ts';
import {
  apply,
  legalActions,
  newHand,
  potOdds,
  potSize,
  stacksAfter,
  type Blinds,
} from '../src/logic/hand.ts';
import { actionText } from '../src/logic/words.ts';
import { allIn, bet, call, check, deckFor, fold, play, raise } from './helpers.ts';

const blinds: Blinds = { small: 10, big: 20 };
const deal = (stacks: number[], button: number, deck = newDeck(), b = blinds) =>
  newHand({ stacks, button, blinds: b, deck });
const full = [1000, 1000, 1000, 1000, 1000];

describe('dealing a hand', () => {
  it('posts the blinds left of the button, and starts left of the big blind', () => {
    const h = deal(full, 3);
    expect([h.smallBlind, h.bigBlind, h.toAct]).toEqual([4, 0, 1]);
    expect(h.seats.map((s) => s.stack)).toEqual([980, 1000, 1000, 1000, 990]);
    expect(h.log.map(actionText)).toEqual(['Quân posts 10', 'You post 20']);
    expect(h.bet).toBe(20);
    expect(h.holes.every((hole) => hole.length === 2)).toBe(true);
    expect(h.deck).toHaveLength(52 - 10);
  });

  it('heads up, has the button post the small blind and act first before the flop only', () => {
    let h = deal([1000, 1000, 0, 0, 0], 0);
    expect([h.smallBlind, h.bigBlind, h.toAct]).toEqual([0, 1, 0]);
    expect(h.holes.map((hole) => hole.length)).toEqual([2, 2, 0, 0, 0]);
    h = play(h, [0, call], [1, check]);
    expect(h.street).toBe('flop');
    expect(h.toAct).toBe(1);
  });

  it('skips seats with no chips, even on the button', () => {
    const h = deal([1000, 0, 1000, 1000, 0], 1);
    expect([h.smallBlind, h.bigBlind, h.toAct]).toEqual([2, 3, 0]);
    expect(h.seats[1]!.status).toBe('out');
  });

  it('refuses a table it cannot deal', () => {
    expect(() => deal([1000, 0, 0, 0, 0], 0)).toThrow(RangeError);
    expect(() => deal([1000, -5, 1000, 0, 0], 0)).toThrow(RangeError);
    expect(() => deal(full, 5)).toThrow(RangeError);
    expect(() => deal(full, 0, newDeck(), { small: 20, big: 10 })).toThrow(RangeError);
    expect(() => deal(full, 0, newDeck().slice(0, 14))).toThrow(RangeError);
  });
});

describe('legal actions', () => {
  it('lets the first player fold, call the big blind, raise to at least 40 or go all in', () => {
    expect(legalActions(deal(full, 3))).toEqual({
      seat: 1,
      fold: true,
      check: false,
      call: 20,
      bet: null,
      raise: { min: 40, max: 1000 },
      allIn: 1000,
    });
  });

  it('gives the big blind the option to check or raise when everyone just calls', () => {
    const h = play(deal(full, 3), [1, call], [2, call], [3, call], [4, call]);
    expect(h.toAct).toBe(0);
    expect(legalActions(h)).toMatchObject({
      fold: false,
      check: true,
      call: null,
      raise: { min: 40 },
    });
    const flop = play(h, [0, check]);
    expect(flop.street).toBe('flop');
    expect(flop.board).toHaveLength(3);
    expect(flop.toAct).toBe(4);
    expect(legalActions(flop)).toMatchObject({
      check: true,
      bet: { min: 20, max: 980 },
      raise: null,
    });
  });

  it('makes the next raise at least as big as the last one', () => {
    let h = play(deal(full, 3), [1, raise(60)]);
    expect(h.minRaise).toBe(40);
    expect(legalActions(h)!.raise).toEqual({ min: 100, max: 1000 });
    expect(apply(h, 2, raise(90))).toMatchObject({ ok: false, error: { code: 'amount' } });
    h = play(h, [2, raise(200)]);
    expect(legalActions(h)!.raise).toEqual({ min: 340, max: 1000 });
  });

  it('refuses what the rules do not allow, with a reason', () => {
    const h = deal(full, 3);
    expect(apply(h, 2, call)).toMatchObject({ ok: false, error: { code: 'not-your-turn' } });
    expect(apply(h, 1, check)).toMatchObject({ ok: false, error: { code: 'illegal' } });
    expect(apply(h, 1, bet(40))).toMatchObject({ ok: false, error: { code: 'illegal' } });
    expect(apply(h, 1, raise(40.5))).toMatchObject({ ok: false, error: { code: 'amount' } });
    expect(apply(h, 1, raise(1001))).toMatchObject({ ok: false, error: { code: 'amount' } });
    const option = play(h, [1, call], [2, call], [3, call], [4, call]);
    expect(apply(option, 0, fold)).toMatchObject({ ok: false, error: { code: 'illegal' } });
    const flop = play(option, [0, check]);
    expect(apply(flop, 4, raise(40))).toMatchObject({ ok: false, error: { code: 'illegal' } });
    expect(apply(flop, 4, call)).toMatchObject({ ok: false, error: { code: 'illegal' } });
    expect(apply(flop, 4, bet(10))).toMatchObject({ ok: false, error: { code: 'amount' } });
    const over = play(h, [1, fold], [2, fold], [3, fold], [4, fold]);
    expect(apply(over, 0, check)).toMatchObject({ ok: false, error: { code: 'hand-over' } });
    expect(legalActions(over)).toBeNull();
  });
});

describe('all-ins and reopening the betting', () => {
  // Button on seat 4: seat 0 posts the small blind, seat 1 the big, seat 2 acts first.
  const table = (short: number, second = 1000) => deal([1000, 1000, 1000, short, second], 4);

  it("doesn't let a short all-in reopen the betting for a player who has acted", () => {
    let h = play(table(90), [2, raise(60)], [3, allIn]);
    expect(h.bet).toBe(90);
    expect(h.minRaise).toBe(40);
    // The button hasn't acted yet, so it may still raise.
    expect(legalActions(h)!.raise).toEqual({ min: 130, max: 1000 });
    h = play(h, [4, call], [0, fold], [1, fold]);
    expect(h.toAct).toBe(2);
    expect(legalActions(h)).toMatchObject({ call: 30, raise: null, allIn: null, fold: true });
  });

  it('reopens it after a full raise', () => {
    const h = play(table(120), [2, raise(60)], [3, allIn], [4, call], [0, fold], [1, fold]);
    expect(h.minRaise).toBe(60);
    expect(legalActions(h)).toMatchObject({ call: 60, raise: { min: 180, max: 1000 } });
  });

  it('reopens it when short all-ins add up to a full raise', () => {
    const h = play(table(90, 115), [2, raise(60)], [3, allIn], [4, allIn], [0, call], [1, fold]);
    expect(h.bet).toBe(115);
    expect(legalActions(h)).toMatchObject({ call: 55, raise: { min: 155, max: 1000 } });
  });

  it('lets a player call for less than the bet when that is all they have', () => {
    const h = play(table(30), [2, raise(60)]);
    expect(legalActions(h)).toMatchObject({ call: 30, raise: null, allIn: 30 });
    const after = play(h, [3, call]);
    expect(after.seats[3]).toMatchObject({ stack: 0, status: 'all-in' });
    expect(after.log.at(-1)).toMatchObject({ move: 'call', put: 30, allIn: true });
  });

  it('allows no raise when no one else could answer it', () => {
    const h = play(deal([1000, 300, 0, 0, 0], 0), [0, raise(60)], [1, allIn]);
    expect(legalActions(h)).toMatchObject({ call: 240, raise: null, allIn: null });
  });
});

describe('ending a hand', () => {
  it('ends at once when everyone else folds, and shows no cards', () => {
    const h = play(deal(full, 3), [1, fold], [2, fold], [3, fold], [4, fold]);
    expect(h.result).toMatchObject({
      showdown: false,
      pots: [{ amount: 30, eligible: [0], contributors: [0, 4], winners: [0], shares: [30] }],
      won: [30, 0, 0, 0, 0],
    });
    expect(h.result!.shown.every((e) => e === null)).toBe(true);
    expect(stacksAfter(h)).toEqual([1010, 1000, 1000, 1000, 990]);
  });

  it('plays the prototype hand from the blinds to the showdown', () => {
    const deck = deckFor(['Ah Qh', '7c 2d', 'Ts 9d', 'Kc 9c', '5s 3d'], 'Kh 8h 4c 2s Jh');
    let h = deal([940, 1150, 1320, 760, 830], 3, deck);
    h = play(h, [1, fold], [2, raise(60)], [3, call], [4, fold], [0, call]);
    expect(h.street).toBe('flop');
    expect(potSize(h)).toBe(190);
    expect(h.toAct).toBe(0);
    h = play(h, [0, check], [2, bet(120)], [3, call]);
    expect(potSize(h)).toBe(430);
    expect(Math.round(100 * potOdds(legalActions(h)!.call!, potSize(h)))).toBe(22);
    h = play(h, [0, call], [0, check], [2, check], [3, check], [0, bet(200)], [2, fold], [3, call]);

    expect(h.street).toBe('showdown');
    expect(h.log.map(actionText)).toEqual([
      'Quân posts 10',
      'You post 20',
      'Hà folds',
      'Dũng raises to 60',
      'Mai calls 60',
      'Quân folds',
      'You call 40',
      'You check',
      'Dũng bets 120',
      'Mai calls 120',
      'You call 120',
      'You check',
      'Dũng checks',
      'Mai checks',
      'You bet 200',
      'Dũng folds',
      'Mai calls 200',
    ]);
    expect(h.result!.pots).toEqual([
      { amount: 950, eligible: [0, 3], contributors: [0, 2, 3, 4], winners: [0], shares: [950] },
    ]);
    expect(words(h.result!.shown[0]!)).toBe('Flush, ace high');
    expect(words(h.result!.shown[3]!)).toBe('Pair of kings');
    expect(h.result!.shown[2]).toBeNull();
    expect(stacksAfter(h)).toEqual([1510, 1150, 1140, 380, 820]);
  });

  it('pays a main pot and side pots after a three-way all-in, and returns the uncalled chips', () => {
    const deck = deckFor(['Ac Ad', 'Kc Kd', 'Qc Qd', '2c 7d', '3h 8s'], '2s 5h 9c Jd 4s');
    let h = deal([100, 300, 500, 1000, 1000], 4, deck);
    h = play(h, [2, allIn], [3, fold], [4, fold], [0, allIn], [1, allIn]);
    expect(h.board).toHaveLength(5);
    expect(h.result!.pots.map((p) => [p.amount, p.eligible, p.winners])).toEqual([
      [300, [0, 1, 2], [0]],
      [400, [1, 2], [1]],
      [200, [2], [2]],
    ]);
    expect(stacksAfter(h)).toEqual([300, 400, 200, 1000, 1000]);
    expect(h.log.slice(2).map(actionText)).toEqual([
      'Dũng raises to 500, all in',
      'Mai folds',
      'Quân folds',
      'You call 90 and are all in',
      'Hà calls 280 and is all in',
    ]);
  });

  it('splits a tied pot, the odd chip to the first winner left of the button', () => {
    const deck = deckFor(['2c 3d', '2d 3c', '4c 6d'], 'As Ks Qs Js Ts');
    let h = deal([1000, 1000, 1000, 0, 0], 0, deck, { small: 5, big: 10 });
    h = play(h, [0, call], [1, fold], [2, check]);
    for (let street = 0; street < 3; street++) h = play(h, [2, check], [0, check]);
    expect(h.result!.pots).toEqual([
      { amount: 25, eligible: [0, 2], contributors: [0, 1, 2], winners: [0, 2], shares: [12, 13] },
    ]);
    expect(stacksAfter(h)).toEqual([1002, 995, 1003, 0, 0]);
  });

  it('deals out the board without betting when only one player can still act', () => {
    const h = play(deal([1000, 50, 0, 0, 0], 0), [0, raise(100)], [1, allIn]);
    expect(h.street).toBe('showdown');
    expect(h.board).toHaveLength(5);
    expect(h.result!.pots.map((p) => [p.amount, p.eligible])).toEqual([
      [100, [0, 1]],
      [50, [0]],
    ]);
    expect(stacksAfter(h).reduce((a, b) => a + b, 0)).toBe(1050);
  });

  it('runs out a hand dealt to two all-in blinds without anyone acting', () => {
    const h = deal([10, 20, 0, 0, 0], 0);
    expect(h.toAct).toBeNull();
    expect(h.result!.showdown).toBe(true);
    expect(stacksAfter(h).reduce((a, b) => a + b, 0)).toBe(30);
  });
});

describe('pot odds', () => {
  it('is the call over the pot after the call', () => {
    expect(potOdds(120, 430)).toBeCloseTo(120 / 550);
    expect(potOdds(0, 430)).toBe(0);
  });
});
