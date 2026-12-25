import { describe, expect, it } from 'vitest';
import { LEAF_WORDS } from '../src/content/ids.ts';
import { IN, OUT, breathAt, secondsOf } from '../src/logic/breathing.ts';
import {
  MAX_REFLECTIONS,
  MAX_TEXT,
  isFull,
  glimpse,
  tidy,
  withReflection,
  withSitting,
} from '../src/logic/journal.ts';
import { DRIFT, LINES_AT, LINE_STAYS, WORDS_STAY, lineAt } from '../src/logic/leaf.ts';
import { createLoop } from '../src/logic/loop.ts';
import {
  LONGEST,
  canLeave,
  carryOn,
  end,
  hold,
  isOver,
  pass,
  ready,
  recordOf,
  start,
  timeLeft,
  type Meditation,
} from '../src/logic/meditation.ts';
import {
  BREATH_MINUTES,
  MAX_SESSIONS,
  emptySave,
  parseSave,
  type SaveData,
} from '../src/logic/save.ts';

const NOW = new Date('2026-12-25T08:00:00.000Z');

/** A meditation on a clock that the test turns: the real frame loop, with made-up frames. */
function sitting(target: number) {
  let one = start(ready('breathing', target));
  let now = 0;
  let next: ((now: number) => void) | undefined;
  const loop = createLoop(
    (delta) => {
      one = pass(one, delta);
      if (isOver(one)) loop.stop();
    },
    { request: (callback) => ((next = callback), 1), cancel: () => (next = undefined) },
    LONGEST,
  );
  loop.start();
  return {
    get one() {
      return one;
    },
    set one(value: Meditation) {
      one = value;
    },
    loop,
    /** Real seconds go by, with so many frames in each. */
    wait(seconds: number, frames = 60) {
      const until = now + seconds * 1000;
      while (now < until) {
        now = Math.min(until, now + 1000 / frames);
        const callback = next;
        next = undefined;
        callback?.(now);
      }
    },
    /** The machine sleeps: time goes by, and there's no frame at all. */
    sleep(seconds: number) {
      now += seconds * 1000;
    },
  };
}

describe('the clock of a meditation', () => {
  it('counts the time that’s spent there, and completes by itself', () => {
    const sit = sitting(60);
    sit.wait(30);
    expect(sit.one.active).toBeCloseTo(30, 1);
    expect(sit.one.state).toBe('active');
    sit.wait(31);
    expect(sit.one).toMatchObject({ active: 60, state: 'completed' });
    expect(sit.loop.running).toBe(false);
  });

  it('keeps time on a slow machine too', () => {
    const sit = sitting(60);
    sit.wait(30, 5);
    expect(sit.one.active).toBeCloseTo(30, 0);
  });

  it('never counts a pause, however long', () => {
    const sit = sitting(60);
    sit.wait(20);
    sit.one = hold(sit.one);
    sit.loop.stop();
    sit.wait(3600);
    expect(sit.one.active).toBeCloseTo(20, 1);
    sit.one = carryOn(sit.one);
    sit.loop.start();
    sit.wait(5);
    expect(sit.one.active).toBeCloseTo(25, 1);
    expect(sit.one.state).toBe('active');
  });

  it('stands still while it’s paused, even if somebody forgets to stop the frames', () => {
    const paused = hold(pass(start(ready('leaf', DRIFT)), 0.2));
    expect(pass(paused, 0.2)).toBe(paused);
    expect(pass(ready('leaf', DRIFT), 0.2).active).toBe(0);
  });

  it('never counts the time a laptop slept', () => {
    const sit = sitting(60);
    sit.wait(20);
    sit.sleep(3600);
    sit.wait(1);
    // The one frame that covers the night counts for a moment.
    expect(sit.one.active).toBeLessThan(21 + LONGEST + 0.05);
    expect(sit.one.state).toBe('active');
  });

  it('can be ended at any second, and is then never completed', () => {
    for (let seconds = 0; seconds < 60; seconds += 1) {
      const sit = sitting(60);
      sit.wait(seconds, 10);
      const over = end(sit.one);
      expect(over.state, `${seconds} s`).toBe('ended');
      expect(isOver(over)).toBe(true);
      // Nothing brings it back, or on.
      expect(carryOn(over)).toBe(over);
      expect(pass(over, 0.2)).toBe(over);
      expect(recordOf(over, NOW)).toMatchObject({ completed: false });
    }
  });

  it('can be ended during a pause, and can’t be ended after its own end', () => {
    expect(end(hold(start(ready('leaf', DRIFT)))).state).toBe('ended');
    const done: Meditation = { ...ready('leaf', DRIFT), active: DRIFT, state: 'completed' };
    expect(end(done)).toBe(done);
  });

  it('can only be left without a question before it has begun', () => {
    const one = ready('breathing', 60);
    expect(canLeave(one)).toBe(true);
    for (const later of [start(one), hold(start(one)), end(start(one))]) {
      expect(canLeave(later)).toBe(false);
    }
  });

  it('is written down as what it was, and not at all if it never began', () => {
    expect(recordOf(ready('breathing', 60), NOW)).toBeUndefined();
    const half: Meditation = { kind: 'breathing', target: 60, active: 31.7, state: 'active' };
    const line = { kind: 'breathing', on: NOW.toISOString(), seconds: 31, completed: false };
    expect(recordOf(half, NOW)).toEqual(line);
    expect(recordOf(hold(half), NOW)).toEqual(line);
    expect(recordOf({ ...half, active: 60, state: 'completed' }, NOW)).toEqual({
      ...line,
      seconds: 60,
      completed: true,
    });
  });

  it('says how much is left, and never nothing while there’s something', () => {
    const one = ready('breathing', 120);
    expect(timeLeft(one)).toBe('2:00');
    expect(timeLeft({ ...one, active: 54.2 })).toBe('1:06');
    expect(timeLeft({ ...one, active: 119.9 })).toBe('0:01');
    expect(timeLeft({ ...one, active: 120 })).toBe('0:00');
  });
});

describe('the breath', () => {
  it('goes in for four seconds and out for six, and is never held', () => {
    expect([IN, OUT]).toEqual([4, 6]);
    expect(breathAt(0)).toEqual({ way: 'in', part: 0, full: 0 });
    expect(breathAt(3.99).way).toBe('in');
    expect(breathAt(4)).toEqual({ way: 'out', part: 0, full: 1 });
    expect(breathAt(9.99).way).toBe('out');
    expect(breathAt(10).way).toBe('in');
    // It's always on its way: only the turn at each end is slow.
    for (let t = 0; t < 10; t += 0.5) {
      const [now, soon] = [breathAt(t + 0.01), breathAt(t + 0.4)];
      if (now.way !== soon.way) continue;
      expect(Math.abs(soon.full - now.full), `${t} s`).toBeGreaterThan(0.005);
    }
  });

  it('never jumps', () => {
    for (let t = 0; t < 30; t += 0.05) {
      expect(Math.abs(breathAt(t + 0.05).full - breathAt(t).full)).toBeLessThan(0.05);
    }
  });

  it('ends at the end of a breath, whatever time is chosen', () => {
    for (const minutes of BREATH_MINUTES) {
      const seconds = secondsOf(minutes);
      expect(seconds).toBe(60 * minutes);
      expect(seconds % (IN + OUT)).toBe(0);
      expect(breathAt(seconds - 0.01).full).toBeLessThan(0.001);
    }
  });
});

describe('the lines on the way', () => {
  it('come one at a time, after the words have gone, and leave the end to the river', () => {
    expect(LINES_AT).toHaveLength(3);
    expect(LINES_AT[0]).toBeGreaterThan(WORDS_STAY + 5);
    expect(LINES_AT[2] + LINE_STAYS).toBeLessThan(DRIFT - 15);
    expect(lineAt(0)).toBeUndefined();
    LINES_AT.forEach((at, i) => {
      expect(lineAt(at - 0.1)).toBeUndefined();
      expect(lineAt(at)).toBe(i);
      expect(lineAt(at + LINE_STAYS - 0.1)).toBe(i);
      expect(lineAt(at + LINE_STAYS)).toBeUndefined();
    });
  });
});

describe('what is kept', () => {
  const line = { kind: 'leaf', on: NOW.toISOString(), seconds: 12, completed: false } as const;

  it('adds a sitting, and lets go of the oldest when there are too many', () => {
    let save: SaveData = emptySave();
    for (let i = 0; i < MAX_SESSIONS + 5; i += 1) save = withSitting(save, { ...line, seconds: i });
    expect(save.sessions).toHaveLength(MAX_SESSIONS);
    expect(save.sessions[0]?.seconds).toBe(5);
    expect(save.sessions.at(-1)?.seconds).toBe(MAX_SESSIONS + 4);
  });

  it('adds an answer with its word, and survives being read back', () => {
    let save = emptySave();
    for (const word of [...LEAF_WORDS, undefined]) {
      save = withReflection(save, { from: 'leaf', word, text: `  Một điều\nnhỏ ${word}  ` }, NOW);
    }
    expect(save.reflections).toHaveLength(5);
    expect(new Set(save.reflections.map(({ id }) => id)).size).toBe(5);
    expect(save.reflections[0]).toMatchObject({ word: 'worry', text: 'Một điều\nnhỏ worry' });
    expect(save.reflections[4]).not.toHaveProperty('word');
    expect(parseSave(JSON.parse(JSON.stringify(save)), NOW)).toEqual(save);
  });

  it('keeps nothing for an empty answer', () => {
    const save = emptySave();
    for (const text of ['', '   ', '\n\t ']) {
      expect(withReflection(save, { from: 'breathing', text }, NOW)).toBe(save);
    }
  });

  it('holds a text to what fits, in composed letters', () => {
    expect(tidy('a'.repeat(MAX_TEXT + 40))).toHaveLength(MAX_TEXT);
    const loose = 'Buông'.normalize('NFD');
    expect(tidy(loose)).toBe('Buông'.normalize('NFC'));
  });

  it('shows only a glimpse of a long text on the leaf, in whole words', () => {
    expect(glimpse('The talk\n\n tomorrow')).toBe('The talk tomorrow');
    const long = 'dòng sông, '.repeat(40).trim();
    const seen = glimpse(long);
    expect(seen.length).toBeLessThanOrEqual(161);
    expect(seen).toMatch(/ (dòng|sông)…$/);
    expect(long.startsWith(seen.slice(0, -1))).toBe(true);
    // A word without an end is cut between letters.
    expect(glimpse('🍂'.repeat(200))).toMatch(/^(🍂)+…$/u);
  });

  it('says when it’s full, and never lets go of what someone wrote', () => {
    let save = emptySave();
    for (let i = 0; i < MAX_REFLECTIONS; i += 1) {
      expect(isFull(save)).toBe(false);
      save = withReflection(save, { from: 'breathing', text: `${i}` }, NOW);
    }
    expect(isFull(save)).toBe(true);
    expect(withReflection(save, { from: 'breathing', text: 'more' }, NOW)).toBe(save);
    expect(save.reflections[0]?.text).toBe('0');
  });
});
