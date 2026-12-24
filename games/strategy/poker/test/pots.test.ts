import { describe, expect, it } from 'vitest';
import { pots, share } from '../src/logic/pots.ts';

const none = [false, false, false, false, false];

describe('pots', () => {
  it('makes one main pot when everyone put in the same', () => {
    expect(pots([60, 60, 60, 0, 0], none)).toEqual([
      { amount: 180, eligible: [0, 1, 2], contributors: [0, 1, 2] },
    ]);
  });

  it("caps the main pot at a short all-in, as in the spec's example", () => {
    // A is all in for 100, B for 300, and C bet 500.
    expect(pots([100, 300, 500], [false, false, false])).toEqual([
      { amount: 300, eligible: [0, 1, 2], contributors: [0, 1, 2] },
      { amount: 400, eligible: [1, 2], contributors: [1, 2] },
      { amount: 200, eligible: [2], contributors: [2] },
    ]);
  });

  it('makes a side pot for each all-in level', () => {
    expect(pots([50, 120, 300, 300, 20], [false, false, false, false, true])).toEqual([
      { amount: 220, eligible: [0, 1, 2, 3], contributors: [0, 1, 2, 3, 4] },
      { amount: 210, eligible: [1, 2, 3], contributors: [1, 2, 3] },
      { amount: 360, eligible: [2, 3], contributors: [2, 3] },
    ]);
  });

  it('keeps folded chips in the pot but never lets a folded seat win', () => {
    const [main] = pots([10, 20, 60, 60, 0], [true, true, false, false, false]);
    expect(main).toEqual({ amount: 150, eligible: [2, 3], contributors: [0, 1, 2, 3] });
  });

  it('adds chips a folded seat put in past everyone still in to the last pot', () => {
    expect(pots([200, 100, 0], [true, false, true])).toEqual([
      { amount: 300, eligible: [1], contributors: [0, 1] },
    ]);
  });

  it('gives the pot to the seats still in when none of them put chips in', () => {
    expect(pots([20, 0, 0], [true, false, false])).toEqual([
      { amount: 20, eligible: [1, 2], contributors: [0] },
    ]);
    expect(pots([0, 0], [false, false])).toEqual([]);
  });
});

describe('sharing a pot', () => {
  it('splits evenly when it can', () => {
    expect(share(100, [1, 3], 0, 5)).toEqual([50, 50]);
    expect(share(90, [2], 0, 5)).toEqual([90]);
  });

  it('gives odd chips one at a time from the first winner left of the button', () => {
    // Button on seat 2: seat 3 is first, then 4, 0, 1.
    expect(share(25, [1, 3], 2, 5)).toEqual([12, 13]);
    expect(share(32, [0, 1, 4], 2, 5)).toEqual([11, 10, 11]);
    expect(share(32, [0, 1, 4], 4, 5)).toEqual([11, 11, 10]);
  });

  it('pays no one when there are no winners', () => {
    expect(share(10, [], 0, 5)).toEqual([]);
  });
});
