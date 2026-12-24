import { describe, expect, it } from 'vitest';
import type { CouncilEvent } from '../src/content/types.ts';
import { bestOption, optionWorth, verdict, worth } from '../src/logic/verdict.ts';

const event: CouncilEvent = {
  id: 'test',
  kind: 'economy',
  domain: 'gold',
  title: 'A test',
  text: 'A test.',
  fact: { chance: 0.5, reveal: ['True.', 'False.'] },
  options: [
    {
      id: 'a',
      label: 'A',
      decree: 'a',
      now: { gold: 100 },
      ifTrue: { gold: 100 },
      outcome: ['A.', 'A.'],
    },
    {
      id: 'b',
      label: 'B',
      decree: 'b',
      ifFalse: { food: 1 },
      later: { in: 2, effects: { gold: 50 } },
      outcome: ['B.', 'B.'],
    },
    { id: 'c', label: 'C', decree: 'c', outcome: ['C.', 'C.'] },
    { id: 'd', label: 'D', decree: 'd', now: { gold: 200 }, outcome: ['D.', 'D.'] },
  ],
  advice: [],
  principle: 'gain',
  lesson: 'A test.',
};

describe('verdicts', () => {
  it('puts every change on one scale', () => {
    expect(worth(undefined)).toBe(0);
    expect(worth({})).toBe(0);
    expect(
      worth({
        gold: 100,
        food: 1,
        military: 10,
        happiness: 2,
        stability: 1,
        relations: { sael: 4, dunmarch: -2 },
        threats: { raids: -1 },
        trade: { sael: true, kerrowan: false },
      }),
    ).toBeCloseTo(10 + 12 + 12 + 3 + 2 + 1 + 6 + 0);
  });

  it('counts known, later and uncertain effects', () => {
    const [a, b] = event.options;
    expect(optionWorth(a!, true)).toBe(20);
    expect(optionWorth(a!, false)).toBe(10);
    expect(optionWorth(b!, true)).toBe(5);
    expect(optionWorth(b!, false)).toBe(17);
  });

  it('calls the best option right, the worst wrong, and the rest mixed', () => {
    expect(verdict(event, 'a', true)).toBe('right');
    expect(verdict(event, 'd', true)).toBe('right');
    expect(verdict(event, 'b', true)).toBe('mixed');
    expect(verdict(event, 'c', true)).toBe('wrong');
    expect(() => verdict(event, 'z', true)).toThrow('has no option "z"');
  });

  it('picks the first of two equal best options', () => {
    expect(bestOption(event, true).id).toBe('a');
    expect(bestOption(event, false).id).toBe('d');
  });
});
