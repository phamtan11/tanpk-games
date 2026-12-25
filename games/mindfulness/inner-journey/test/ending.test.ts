import { describe, expect, it } from 'vitest';
import { SEAT, START } from '../src/content/river.ts';
import { ENDING, LINE, RISEN, RISES, isClear, riseAt } from '../src/logic/ending.ts';
import { finish, trailOf, type Trail } from '../src/logic/explore.ts';
import { end, hold, pass, ready, recordOf, start } from '../src/logic/meditation.ts';
import { begin, emptySave } from '../src/logic/save.ts';

const NOW = new Date('2026-12-25T08:00:00.000Z');
const away = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('the way up over the falls', () => {
  it('goes on without a leap, never through the water or the rock', () => {
    let last = riseAt(0);
    for (let t = 0; t <= ENDING + 5; t += 1 / 30) {
      const now = riseAt(t);
      expect(isClear(now.from), `${t}`).toBe(true);
      // Never faster than 4 metres a second, and the picture never swings round.
      expect(away(now.from, last.from) * 30, `${t}`).toBeLessThan(4.2);
      const turn = Math.atan2(now.to.x - now.from.x, now.to.z - now.from.z);
      const before = Math.atan2(last.to.x - last.from.x, last.to.z - last.from.z);
      expect(Math.abs(turn - before) * 30, `${t}`).toBeLessThan(0.3);
      last = now;
    }
  });

  it('ends with all of the river in the picture, from the seat to the first step', () => {
    const { from, to } = riseAt(RISEN);
    expect(riseAt(ENDING)).toEqual({ from, to });
    /** How far below the horizon a place is, in degrees. */
    const down = (z: number, y: number) => (Math.atan2(from.y - y, z - from.z) * 180) / Math.PI;
    const middle = down(to.z, to.y);
    // The picture is 50 degrees high.
    expect(down(SEAT.z, 13)).toBeLessThan(middle + 25);
    expect(down(START.z, 1)).toBeGreaterThan(middle - 25);
  });

  it('comes before the words', () => {
    expect(RISES).toBeLessThan(LINE);
    expect(LINE).toBeLessThan(ENDING);
  });
});

describe('the end of the walk', () => {
  const trail: Trail = trailOf(begin(emptySave(), NOW).chapter!);

  it('is written down once', () => {
    const done = finish(trail, NOW);
    expect(done.chapter.finished).toBe(NOW.toISOString());
    expect(finish(done, new Date(0))).toBe(done);
    // Nothing else changes, whatever was found or not.
    expect({ ...done.chapter, finished: undefined }).toEqual({
      ...trail.chapter,
      finished: undefined,
    });
  });

  it('has the meditations’ clock, and isn’t one of them', () => {
    let one = start(ready('ending', ENDING));
    for (let i = 0; i < 10; i += 1) one = pass(one, 0.25);
    expect(one.active).toBe(2.5);
    expect(pass(hold(one), 5).active).toBe(2.5);
    expect(recordOf(one)).toBeUndefined();
    expect(recordOf(end(one))).toBeUndefined();
  });
});
