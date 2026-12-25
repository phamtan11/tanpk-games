import { describe, expect, it } from 'vitest';
import { createRng, type Rng } from '@tanpk-games/platform';
import { AREA_IDS, FRAGMENT_IDS } from '../src/content/ids.ts';
import {
  DEFAULT_SETTINGS,
  MAX_SESSIONS,
  SENSITIVITY,
  begin,
  emptySave,
  parseSave,
  type SaveData,
} from '../src/logic/save.ts';

const NOW = new Date('2026-12-25T08:00:00.000Z');
const THEN = '2026-12-24T06:30:00.000Z';

/** A walk that's well on its way, as the game itself saves it. */
const WALK: SaveData = {
  chapter: {
    begun: THEN,
    area: 'river',
    visited: ['shore', 'path', 'river'],
    fragments: [
      { id: 'boat', on: THEN },
      { id: 'key', on: '2026-12-24T06:40:00.000Z' },
    ],
    stones: true,
    light: false,
    lines: ['shore', 'path'],
    finished: '2026-12-24T07:00:00.000Z',
  },
  sessions: [
    { kind: 'walk', on: THEN, seconds: 610 },
    { kind: 'breathing', on: THEN, seconds: 120, completed: true },
    { kind: 'leaf', on: THEN, seconds: 45, completed: false },
  ],
  reflections: [
    { id: 'a1', on: THEN, from: 'leaf', word: 'worry', text: 'Chuyện ở công ty.' },
    { id: 'a2', on: THEN, from: 'ending', text: 'Nothing today.' },
  ],
  settings: {
    ...DEFAULT_SETTINGS,
    master: 0.4,
    sensitivity: 1.5,
    invertY: true,
    smoothCamera: false,
    quality: 'high',
    breathMinutes: 5,
    showTime: true,
  },
};

const reload = (save: unknown) => parseSave(JSON.parse(JSON.stringify(save)), NOW);

describe('a save', () => {
  it('comes back as it was', () => {
    expect(reload(WALK)).toEqual(WALK);
    expect(reload(emptySave())).toEqual(emptySave());
  });

  it('is empty when there is nothing, or nothing readable', () => {
    for (const value of [undefined, null, 'walk', 7, [], {}]) {
      expect(parseSave(value, NOW)).toEqual(emptySave());
    }
  });

  it('begins the walk at the shore, once', () => {
    const begun = begin(emptySave(), NOW);
    expect(begun.chapter).toEqual({
      begun: NOW.toISOString(),
      area: 'shore',
      visited: ['shore'],
      fragments: [],
      stones: false,
      light: false,
      lines: [],
    });
    expect(reload(begun)).toEqual(begun);
    // Continue: the walk is the one that was there.
    expect(begin(WALK, NOW)).toBe(WALK);
  });
});

describe('a broken or edited save', () => {
  it('keeps the walk when only parts of it make sense', () => {
    const chapter = reload({
      chapter: {
        begun: 'last week',
        area: 'the moon',
        visited: ['falls', 'falls', 'cellar', 3],
        fragments: [{ id: 'watch', on: 'noon' }, { id: 'watch', on: THEN }, { id: 'sword' }, 'cup'],
        stones: 'yes',
        light: true,
        lines: 'all',
        finished: 12,
      },
    }).chapter;
    expect(chapter).toEqual({
      begun: NOW.toISOString(),
      area: 'shore',
      // The area the player is in counts as visited.
      visited: ['shore', 'falls'],
      // Found is found, even if its date was lost.
      fragments: [{ id: 'watch', on: NOW.toISOString() }],
      stones: false,
      light: true,
      lines: [],
    });
  });

  it('drops a sitting without a kind or a date, and keeps its time in range', () => {
    const { sessions } = reload({
      sessions: [
        { kind: 'walk', on: THEN, seconds: -4, completed: true },
        { kind: 'breathing', on: THEN, seconds: 1e12, completed: 'yes' },
        { kind: 'leaf', on: THEN, seconds: '60', completed: true },
        { kind: 'nap', on: THEN, seconds: 60 },
        { kind: 'walk', on: 'today', seconds: 60 },
        null,
      ],
    });
    expect(sessions).toEqual([
      { kind: 'walk', on: THEN, seconds: 0 },
      { kind: 'breathing', on: THEN, seconds: 86_400, completed: false },
      { kind: 'leaf', on: THEN, seconds: 0, completed: true },
    ]);
  });

  it('keeps the newest sittings when there are too many', () => {
    const sessions = Array.from({ length: MAX_SESSIONS + 5 }, (_, seconds) => ({
      kind: 'walk',
      on: THEN,
      seconds,
    }));
    const kept = reload({ sessions }).sessions;
    expect(kept).toHaveLength(MAX_SESSIONS);
    expect(kept[0]?.seconds).toBe(5);
  });

  it('never cuts or drops a person’s words', () => {
    const long = 'Dài '.repeat(400);
    const many = Array.from({ length: 260 }, (_, i) => ({
      id: `n${i}`,
      on: THEN,
      from: 'leaf',
      text: `${i}`,
    }));
    const { reflections } = reload({
      reflections: [
        { text: long },
        { id: 'same', on: THEN, from: 'leaf', word: 'hunger', text: 'one' },
        { id: 'same', on: THEN, from: 'leaf', word: 'regret', text: 'two' },
        { id: 'same', on: THEN, from: 'the bus', text: 'three' },
        { id: 'blank', on: THEN, from: 'leaf', text: '  ' },
        { id: 'none', on: THEN, from: 'leaf' },
        ...many,
      ],
    });
    expect(reflections.slice(0, 4)).toEqual([
      { id: 'r0', on: NOW.toISOString(), from: 'ending', text: long },
      { id: 'same', on: THEN, from: 'leaf', text: 'one' },
      { id: 'same-2', on: THEN, from: 'leaf', word: 'regret', text: 'two' },
      { id: 'same-3', on: THEN, from: 'ending', text: 'three' },
    ]);
    expect(reflections).toHaveLength(4 + many.length);
    expect(new Set(reflections.map((r) => r.id)).size).toBe(reflections.length);
  });

  it('brings every setting back into its range', () => {
    expect(
      reload({
        settings: {
          master: 7,
          music: -1,
          ambience: null,
          effects: 0,
          sensitivity: 99,
          invertY: 'no',
          smoothCamera: false,
          quality: 'ultra',
          breathMinutes: 4,
          showTime: 1,
        },
      }).settings,
    ).toEqual({
      ...DEFAULT_SETTINGS,
      master: 1,
      music: 0,
      effects: 0,
      sensitivity: SENSITIVITY.max,
      smoothCamera: false,
    });
    expect(reload({ settings: 'loud' }).settings).toEqual(DEFAULT_SETTINGS);
  });

  it('never throws, whatever is in it, and reads the same the second time', () => {
    const rng = createRng('inner-journey-save');
    for (let i = 0; i < 2000; i += 1) {
      const save = parseSave(mangle(WALK, rng), NOW);
      expect(reload(save)).toEqual(save);
      expect(save.chapter === null || AREA_IDS.includes(save.chapter.area)).toBe(true);
      for (const { id } of save.chapter?.fragments ?? []) expect(FRAGMENT_IDS).toContain(id);
    }
  });
});

/** A copy with some of its values replaced by junk, at any depth. */
function mangle(value: unknown, rng: Rng): unknown {
  if (rng.next() < 0.08) {
    const junk = [null, 'x', -1, 1e300, true, [], {}, [null], '2026-02-31', undefined];
    return junk[rng.int(0, junk.length - 1)];
  }
  if (Array.isArray(value)) return value.map((item) => mangle(item, rng));
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mangle(item, rng)]));
  }
  return value;
}
