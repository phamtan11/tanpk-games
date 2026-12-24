import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { newDeck, parseCards } from '../src/logic/cards.ts';
import {
  againstOne,
  drawChance,
  madeStrength,
  outs,
  simulate,
  SIMULATION_BUDGET,
  startingStrength,
} from '../src/logic/ai/strength.ts';
import { SLOW } from './helpers.ts';

const start = (text: string) => startingStrength(parseCards(text));

describe('startingStrength', () => {
  it('puts aces first and seven-two offsuit last', () => {
    expect(start('As Ah')).toBeGreaterThan(0.99);
    expect(start('7c 2d')).toBeLessThan(0.02);
  });

  it('ranks pairs, suits and connectors as players do', () => {
    expect(start('Ks Kh')).toBeGreaterThan(start('As Kd'));
    expect(start('As Ks')).toBeGreaterThan(start('Ad Kc'));
    expect(start('Jh Th')).toBeGreaterThan(start('Jd Tc'));
    expect(start('Jh Th')).toBeGreaterThan(start('Jh 6h'));
    expect(start('8s 8d')).toBeGreaterThan(start('Qc 9d'));
    // The card order doesn't matter.
    expect(start('Kd As')).toBe(start('As Kd'));
  });

  it('spreads the 1,326 starting hands evenly between 0 and 1', () => {
    const deck = newDeck();
    let sum = 0;
    let count = 0;
    let top10 = 0;
    for (let i = 0; i < deck.length; i++) {
      for (let j = i + 1; j < deck.length; j++) {
        const s = startingStrength([deck[i]!, deck[j]!]);
        expect(s).toBeGreaterThan(0);
        expect(s).toBeLessThan(1);
        sum += s;
        count++;
        if (s >= 0.9) top10++;
      }
    }
    expect(count).toBe(1326);
    expect(sum / count).toBeCloseTo(0.5, 2);
    expect(top10 / count).toBeCloseTo(0.1, 1);
  });

  it('needs two cards', () => {
    expect(() => start('As')).toThrow(RangeError);
  });
});

describe('madeStrength', () => {
  const made = (hole: string, board: string) => madeStrength(parseCards(hole), parseCards(board));

  it('orders made hands by category, then by their top card', () => {
    const board = '2c 7d 9h';
    expect(made('Ac Kd', board)).toBeGreaterThan(made('Jc 8d', board));
    expect(made('2d 3c', board)).toBeGreaterThan(made('Ac Kd', board));
    expect(made('9c Kd', board)).toBeGreaterThan(made('2d 3c', board));
    expect(made('9c 7c', board)).toBeGreaterThan(made('9c Kd', board));
    expect(made('8c Tc', '7d 9h Jc')).toBeGreaterThan(made('9c 7c', board));
    expect(made('Ah Kh', '2h 7h 9h')).toBeGreaterThan(made('8c Tc', '7d 9h Jc'));
    expect(made('Ah Kh', 'Qh Jh Th')).toBe(1);
  });

  it('stays between 0 and 1', () => {
    for (const [hole, board] of [
      ['2c 3d', '7h 8s Td'],
      ['Ac Ad', 'Ah As Kd'],
    ] as const) {
      const s = made(hole, board);
      expect(s).toBeGreaterThan(0);
      expect(s).toBeLessThanOrEqual(1);
    }
  });
});

describe('simulate', { timeout: SLOW }, () => {
  const frozen = () => 0;

  it('finds aces win about 85% of the time against one random hand', () => {
    const r = simulate(parseCards('As Ah'), [], 1, 4000, createRng(1), frozen);
    expect(r.deals).toBe(4000);
    expect(r.equity).toBeGreaterThan(0.82);
    expect(r.equity).toBeLessThan(0.88);
  });

  it('drops as more players stay in', () => {
    const one = simulate(parseCards('Ts Th'), [], 1, 2000, createRng(2), frozen).equity;
    const four = simulate(parseCards('Ts Th'), [], 4, 2000, createRng(2), frozen).equity;
    expect(four).toBeLessThan(one);
  });

  it('knows the nuts win, and that a board everyone plays is split', () => {
    const nuts = simulate(parseCards('Ah Kh'), parseCards('Qh Jh Th 2c 3d'), 3, 200, createRng(3));
    expect(nuts.equity).toBe(1);
    const split = simulate(parseCards('2c 3d'), parseCards('Ah Kh Qh Jh Th'), 2, 200, createRng(3));
    expect(split.equity).toBeCloseTo(1 / 3, 10);
  });

  it('does worse against players narrowed to strong starting hands', () => {
    const hole = parseCards('Ts 9s');
    const any = simulate(hole, [], 2, 2000, createRng(7), frozen).equity;
    const strong = simulate(hole, [], 2, 2000, createRng(7), frozen, [0.9, 0.9]).equity;
    const one = simulate(hole, [], 2, 2000, createRng(7), frozen, [0, 0.9]).equity;
    expect(strong).toBeLessThan(one);
    expect(one).toBeLessThan(any);
  });

  it('wins everything with nobody left', () => {
    expect(simulate(parseCards('2c 3d'), [], 0, 300, createRng(4))).toEqual({
      equity: 1,
      deals: 0,
    });
  });

  it('stops when its time budget runs out', () => {
    let t = 0;
    const clock = () => (t += SIMULATION_BUDGET / 4);
    const r = simulate(parseCards('As Kd'), parseCards('2c 7d 9h'), 4, 1000, createRng(5), clock);
    expect(r.deals).toBeGreaterThan(0);
    expect(r.deals).toBeLessThan(1000);
    expect(r.equity).toBeGreaterThan(0);
  });

  // Wall-clock time: a garbage collection or a busy machine can stall one run, so try again.
  it('decides on the slowest case well inside 50 ms', { retry: 3 }, () => {
    const started = performance.now();
    simulate(parseCards('As Kd'), parseCards('2c 7d 9h'), 4, 1000, createRng(6));
    expect(performance.now() - started).toBeLessThan(50);
  });
});

describe('againstOne', () => {
  it('turns a share against several players into the chance against one', () => {
    expect(againstOne(0.4, 1)).toBe(0.4);
    expect(againstOne(0.25, 3)).toBeCloseTo(0.63, 2);
    expect(againstOne(0.5, 0)).toBe(0.5);
  });
});

describe('outs and drawChance', () => {
  const count = (hole: string, board: string) => outs(parseCards(hole), parseCards(board));

  it('counts nine outs for a flush draw and eight for an open-ended straight draw', () => {
    expect(count('Ah 9h', 'Kh 4h 2c')).toBe(9);
    expect(count('9c 8d', '7h 6s 2c')).toBe(8);
    expect(count('9c 8d', '7h 5s 2c')).toBe(4);
  });

  it('counts nothing on the river, before the flop, or with a straight already made', () => {
    expect(count('Ah 9h', 'Kh 4h 2c 3d Jc')).toBe(0);
    expect(count('Ah 9h', '')).toBe(0);
    expect(count('9c 8d', '7h 6s 5c')).toBe(0);
  });

  it('ignores cards that only make the board as good as your hand', () => {
    expect(count('Ac Ad', '5h 6s 7c 8d')).toBe(0);
  });

  it('gives the chance of hitting by the river', () => {
    const flop = parseCards('Kh 4h 2c');
    expect(drawChance(9, flop)).toBeCloseTo(0.35, 2);
    expect(drawChance(8, flop)).toBeCloseTo(0.315, 2);
    expect(drawChance(9, parseCards('Kh 4h 2c 7d'))).toBeCloseTo(9 / 46, 10);
    expect(drawChance(9, [])).toBe(0);
  });
});
