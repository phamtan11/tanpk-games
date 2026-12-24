import { describe, expect, it } from 'vitest';
import { cardCode, type Card } from '../src/logic/cards.ts';
import { newHand } from '../src/logic/hand.ts';
import { observe } from '../src/logic/ai/observe.ts';
import { emptyReads, readHand, readOf } from '../src/logic/ai/reads.ts';
import { call, check, deckFor, fold, play, raise } from './helpers.ts';

const BLINDS = { small: 10, big: 20 };
const HOLES = ['As Kd', '7c 7d', 'Qh Jh', '2s 3s', '9c Td'];

const deal = (stacks = [1000, 1000, 1000, 1000, 1000], button = 0) =>
  newHand({ stacks, button, blinds: BLINDS, deck: deckFor(HOLES, 'Kh 8h 4c Jc 2d') });

/** Every card anywhere inside a value. */
function cardsIn(value: unknown, found: Card[] = []): Card[] {
  if (Array.isArray(value)) value.forEach((v) => cardsIn(v, found));
  else if (value && typeof value === 'object') {
    if ('rank' in value && 'suit' in value) found.push(value as Card);
    else Object.values(value).forEach((v) => cardsIn(v, found));
  }
  return found;
}

describe('observe', () => {
  it('shows the seat to act its cards and the public table', () => {
    // Button 0: seat 1 posts 10, seat 2 posts 20, seat 3 acts first.
    const obs = observe(deal());
    expect(obs.seat).toBe(3);
    expect(obs.hole.map(cardCode)).toEqual(['2s', '3s']);
    expect(obs.board).toEqual([]);
    expect(obs.street).toBe('preflop');
    expect(obs.pot).toBe(30);
    expect(obs.toCall).toBe(20);
    expect(obs.bet).toBe(20);
    expect(obs.stack).toBe(1000);
    expect(obs.inStreet).toBe(0);
    expect(obs.committed).toBe(0);
    expect(obs.opponents).toBe(4);
    expect(obs.bigBlind).toBe(20);
    expect(obs.legal.seat).toBe(3);
    expect(obs.log.map((a) => a.move)).toEqual(['small-blind', 'big-blind']);
    expect(obs.seats).toHaveLength(5);
  });

  it('never holds a card the seat cannot see', () => {
    let h = deal();
    h = play(h, [3, call], [4, call], [0, call], [1, call], [2, check]);
    const obs = observe(h);
    const visible = [...obs.hole, ...obs.board].map(cardCode).sort();
    expect(cardsIn(obs).map(cardCode).sort()).toEqual(visible);
    expect(obs.board.map(cardCode)).toEqual(['Kh', '8h', '4c']);
  });

  it('places the button last and the first seat after it first', () => {
    let h = deal();
    h = play(h, [3, call], [4, call], [0, call], [1, call], [2, check]);
    // After the flop seat 1 acts first.
    expect(observe(h).position).toBe(0);
    h = play(h, [1, check], [2, check], [3, check], [4, check]);
    expect(observe(h).seat).toBe(0);
    expect(observe(h).position).toBe(1);
  });

  it('counts only the players still in, and the effective stack against the deepest', () => {
    let h = deal([1000, 300, 1000, 2000, 500], 0);
    h = play(h, [3, fold], [4, raise(100)], [0, call], [1, fold]);
    const obs = observe(h);
    expect(obs.seat).toBe(2);
    expect(obs.opponents).toBe(2);
    expect(obs.toCall).toBe(80);
    expect(obs.effectiveStack).toBe(1000);
    expect(obs.position).toBe(0);
  });

  it('caps the effective stack at its own chips', () => {
    const h = deal([1000, 1000, 1000, 150, 1000], 0);
    const obs = observe(h);
    expect(obs.seat).toBe(3);
    expect(obs.effectiveStack).toBe(150);
  });

  it('refuses a hand that is over', () => {
    let h = deal();
    h = play(h, [3, fold], [4, fold], [0, fold], [1, fold]);
    expect(h.result).not.toBeNull();
    expect(() => observe(h)).toThrow(/over/);
  });
});

describe('reads', () => {
  it('counts bets and raises against calls, from the public record only', () => {
    let h = deal();
    h = play(h, [3, raise(60)], [4, call], [0, fold], [1, fold], [2, call]);
    const reads = readHand(emptyReads(5), h.log);
    expect(reads.aggressive).toEqual([0, 0, 0, 1, 0]);
    expect(reads.passive).toEqual([0, 0, 1, 0, 1]);
  });

  it('starts every seat at 40% and trusts it more as hands go by', () => {
    const none = readOf(emptyReads(5), 1);
    expect(none.aggression).toBe(0.4);
    expect(none.weight).toBe(0);
    const reads = { aggressive: [0, 30, 0, 0, 0], passive: [0, 5, 0, 0, 0] };
    const read = readOf(reads, 1);
    expect(read.aggression).toBeGreaterThan(0.75);
    expect(read.weight).toBeGreaterThan(0.6);
    expect(readOf(emptyReads(2), 7)).toEqual(none);
  });
});
