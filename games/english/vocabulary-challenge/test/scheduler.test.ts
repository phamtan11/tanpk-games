import { afterEach, describe, expect, it, vi } from 'vitest';
import { addDays, dayOf, isDay } from '../src/logic/dates.ts';
import { INTERVAL_DAYS, isDue, isNew, review, TOP_BOX } from '../src/logic/scheduler.ts';

describe('days', () => {
  it('counts calendar days in local time, across months and years', () => {
    expect(dayOf(new Date(2026, 11, 20, 23, 59))).toBe('2026-12-20');
    expect(addDays('2026-12-20', 16)).toBe('2027-01-05');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('recognises valid days only', () => {
    expect(isDay('2026-12-20')).toBe(true);
    expect(isDay('2026-02-30')).toBe(false);
    expect(isDay('20 Dec')).toBe(false);
    expect(isDay(20261220)).toBe(false);
  });
});

describe('Leitner scheduling', () => {
  const today = '2026-12-20';

  it('waits 0, 0, 1, 3, 7 and 16 days by box', () => {
    expect(INTERVAL_DAYS).toEqual([0, 0, 1, 3, 7, 16]);
  });

  it('moves a word up one box for each right answer, then holds it at the top', () => {
    let progress = review(undefined, true, today);
    expect(progress).toEqual({ box: 1, due: today, seen: 1, misses: 0, lastCorrect: true });
    const expected = [
      [2, '2026-12-21'],
      [3, '2026-12-23'],
      [4, '2026-12-27'],
      [5, '2027-01-05'],
      [5, '2027-01-05'],
    ] as const;
    for (const [box, due] of expected) {
      progress = review(progress, true, today);
      expect(progress.box).toBe(box);
      expect(progress.due).toBe(due);
    }
    expect(progress.box).toBe(TOP_BOX);
    expect(progress.seen).toBe(6);
  });

  it('sends a missed word back to box 1, due again the same day', () => {
    const known = { box: 4, due: today, seen: 5, misses: 0, lastCorrect: true };
    expect(review(known, false, today)).toEqual({
      box: 1,
      due: today,
      seen: 6,
      misses: 1,
      lastCorrect: false,
    });
    expect(review(undefined, false, today).box).toBe(1);
  });

  it('knows which words are new and which are due', () => {
    expect(isNew(undefined)).toBe(true);
    expect(isNew({ box: 0, due: today, seen: 0, misses: 0, lastCorrect: false })).toBe(true);
    const word = review(review(undefined, true, today), true, today);
    expect(isDue(word, today)).toBe(false);
    expect(isDue(word, addDays(today, 1))).toBe(true);
    expect(isDue(undefined, today)).toBe(false);
  });

  describe('with a fake clock', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('brings a word back on the days the rule says', () => {
      vi.useFakeTimers();
      const playOn = (date: Date) => {
        vi.setSystemTime(date);
        return dayOf(new Date());
      };

      // Monday evening: learnt, then right again in a later round.
      let day = playOn(new Date(2026, 11, 21, 21, 0));
      let word = review(undefined, true, day);
      expect(isDue(word, day)).toBe(true);
      word = review(word, true, day);

      // Due Tuesday, not before midnight.
      expect(isDue(word, playOn(new Date(2026, 11, 21, 23, 59)))).toBe(false);
      day = playOn(new Date(2026, 11, 22, 0, 1));
      expect(isDue(word, day)).toBe(true);

      // Missed on Tuesday: back to box 1 and due the same day.
      word = review(word, false, day);
      expect(word.box).toBe(1);
      expect(isDue(word, day)).toBe(true);
    });
  });
});
