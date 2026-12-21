import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/content/index.ts';
import { changeChips, dayOf, DAYS, energyText, percent, signed } from '../src/ui/text.ts';

describe('the words on screen', () => {
  it('finds the day of every scene', () => {
    expect(dayOf('Wednesday, 18:10')).toBe(2);
    expect(dayOf('Late')).toBe(0);
    for (const scene of SCENES) expect(DAYS[dayOf(scene.time)]).toBe(scene.time.split(',')[0]);
  });

  it('signs numbers with a real minus sign', () => {
    expect(signed(10)).toBe('+10');
    expect(signed(-5)).toBe('−5');
  });

  it('shows meter changes as chips in the meters’ order, with words', () => {
    expect(changeChips({ morale: -5, trust: 10 }, 1)).toEqual([
      { label: 'Team trust +10', tone: 'positive' },
      { label: 'Morale −5', tone: 'negative' },
      { label: 'Energy −1', tone: 'neutral' },
    ]);
    expect(changeChips({ delivery: 0 })).toEqual([]);
  });

  it('writes costs and chances in words', () => {
    expect(energyText(0)).toBe('Free');
    expect(energyText(2)).toBe('2 energy');
    expect(percent(0.4)).toBe('40%');
    expect(percent(0.6000000001)).toBe('60%');
  });
});
