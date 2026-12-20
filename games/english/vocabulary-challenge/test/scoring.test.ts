import { describe, expect, it } from 'vitest';
import {
  HINT_COST,
  multiplier,
  points,
  POINTS_RIGHT,
  SCORING_RULES,
  SPEED_BONUS_MAX,
  speedBonus,
  SPRINT_SECONDS,
  stars,
} from '../src/logic/scoring.ts';

describe('scoring', () => {
  it('multiplies from 4 and from 8 in a row', () => {
    expect([1, 3, 4, 7, 8, 20].map(multiplier)).toEqual([1, 1, 1.5, 1.5, 2, 2]);
  });

  it('gives a speed bonus in proportion to the time left', () => {
    expect(speedBonus(SPRINT_SECONDS * 1000)).toBe(SPEED_BONUS_MAX);
    expect(speedBonus(6000)).toBe(25);
    expect(speedBonus(0)).toBe(0);
    expect(speedBonus(-500)).toBe(0);
    expect(speedBonus(60_000)).toBe(SPEED_BONUS_MAX);
  });

  it('scores nothing for a wrong answer, whatever else happened', () => {
    expect(
      points({ correct: false, mode: 'sprint', msLeft: 12000, usedHint: false, streak: 9 }),
    ).toBe(0);
  });

  it('adds the speed bonus in Sprint only', () => {
    const right = { correct: true, msLeft: 12000, usedHint: false, streak: 1 } as const;
    expect(points({ ...right, mode: 'relaxed' })).toBe(POINTS_RIGHT);
    expect(points({ ...right, mode: 'sprint' })).toBe(POINTS_RIGHT + SPEED_BONUS_MAX);
  });

  it('takes the hint off before the multiplier', () => {
    const peek = { correct: true, mode: 'relaxed', msLeft: 0, usedHint: true } as const;
    expect(points({ ...peek, streak: 1 })).toBe(POINTS_RIGHT - HINT_COST);
    expect(points({ ...peek, streak: 4 })).toBe((POINTS_RIGHT - HINT_COST) * 1.5);
  });

  it('gives stars at 6, 8 and 10 of 10', () => {
    expect([5, 6, 7, 8, 9, 10].map((n) => stars(n, 10))).toEqual([0, 1, 1, 2, 2, 3]);
    expect(stars(0, 0)).toBe(0);
  });
});

describe('the scoring rules players read', () => {
  it.each(SCORING_RULES.examples)('$case: $sum', ({ scored, sum }) => {
    const shown = Number(sum.split('=').at(-1)?.trim());
    expect(points(scored)).toBe(shown);
  });

  it('states the same numbers as the code', () => {
    const text = SCORING_RULES.lines.join(' ');
    for (const value of [POINTS_RIGHT, SPRINT_SECONDS, SPEED_BONUS_MAX, HINT_COST]) {
      expect(text).toContain(String(value));
    }
    expect(text).toContain('×1.5 from 4');
    expect(text).toContain('×2 from 8');
    expect(multiplier(4)).toBe(1.5);
    expect(multiplier(8)).toBe(2);
    expect(text).toContain('one for 6 of 10 right first time, two for 8, three for 10');
  });
});
