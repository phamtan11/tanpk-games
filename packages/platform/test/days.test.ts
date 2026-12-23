import { describe, expect, it } from 'vitest';
import { addDays, dayOf, isDay, longDay, shortDay } from '../src/days.ts';

describe('days', () => {
  it('writes a local date as YYYY-MM-DD', () => {
    expect(dayOf(new Date(2026, 11, 24, 23, 59))).toBe('2026-12-24');
    expect(dayOf(new Date(2027, 0, 5))).toBe('2027-01-05');
  });

  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('accepts only real days', () => {
    expect(isDay('2026-12-24')).toBe(true);
    expect(isDay('2026-02-30')).toBe(false);
    expect(isDay('24 Dec 2026')).toBe(false);
    expect(isDay(20261224)).toBe(false);
  });

  it('writes a short day for share texts', () => {
    expect(shortDay('2026-12-23')).toBe('23 Dec 2026');
    expect(shortDay('2027-09-01')).toBe('1 Sep 2027');
  });

  it('writes a long day for headings', () => {
    expect(longDay('2026-12-23')).toBe('23 December 2026');
  });
});
