import { describe, expect, it } from 'vitest';
import { AREA_IDS, FRAGMENT_IDS } from '../src/content/ids.ts';
import { CHART, chartOf } from '../src/logic/chart.ts';
import {
  STROLL,
  newest,
  setOut,
  strollOf,
  withReflection,
  withSitting,
  withoutReflection,
} from '../src/logic/journal.ts';
import { afresh, begin, emptySave, parseSave } from '../src/logic/save.ts';

const ON = '2026-12-25T08:00:00.000Z';
const NOW = new Date(ON);

describe('the journal', () => {
  const kept = ['one', 'two', 'three'].reduce(
    (save, text) => withReflection(save, { from: 'ending', text }, NOW),
    emptySave(),
  );

  it('loses the one answer that’s deleted, and nothing else', () => {
    const [one, two, three] = kept.reflections;
    expect(withoutReflection(kept, two!.id)).toEqual({ ...kept, reflections: [one, three] });
    expect(withoutReflection(kept, 'nobody').reflections).toEqual(kept.reflections);
  });

  it('shows the newest first, whatever order they were written in', () => {
    const at = (on: string, n: number) => ({ on, n });
    const all = [
      at('2026-12-24T08:00:00.000Z', 1),
      // The same moment in another time zone's words.
      at('2026-12-25T09:00:00+07:00', 2),
      at('2026-12-25T01:00:00.000Z', 3),
      at('2026-12-25T02:00:00.000Z', 4),
    ];
    expect(newest(all).map(({ n }) => n)).toEqual([2, 4, 3, 1]);
    expect(all[0]!.n).toBe(1);
  });

  it('has a line for a walk, but not for somebody who only looked in', () => {
    expect(strollOf(setOut(NOW))).toBeUndefined();
    expect(strollOf({ on: ON, seconds: STROLL - 0.1 })).toBeUndefined();
    const line = strollOf({ on: ON, seconds: 312.8 })!;
    expect(line).toEqual({ kind: 'walk', on: ON, seconds: 312 });
    const save = withSitting(emptySave(), line);
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });
});

describe('starting over', () => {
  const walked = withSitting(
    withReflection(begin(emptySave(), NOW), { from: 'leaf', word: 'worry', text: 'x' }, NOW),
    { kind: 'leaf', on: ON, seconds: 180, completed: true },
  );
  const liked = { ...walked, settings: { ...walked.settings, music: 0.2 } };

  it('takes the walk back, and leaves the journal alone', () => {
    expect(afresh(liked, false)).toEqual({ ...liked, chapter: null });
  });

  it('empties the journal only when asked to, and never the settings', () => {
    expect(afresh(liked, true)).toEqual({ ...emptySave(), settings: liked.settings });
  });
});

describe('the drawing of the river', () => {
  const inside = (path: string) => {
    const numbers = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
    for (let i = 0; i < numbers.length; i += 2) {
      expect(numbers[i]).toBeGreaterThanOrEqual(0);
      expect(numbers[i]).toBeLessThanOrEqual(CHART.width);
      expect(numbers[i + 1]).toBeGreaterThanOrEqual(0);
      expect(numbers[i + 1]).toBeLessThanOrEqual(CHART.height - 3);
    }
  };

  it('has room for all of it', () => {
    const { islands, found, beyond } = chartOf(AREA_IDS, FRAGMENT_IDS);
    expect(islands.map(({ id }) => id)).toEqual(['shore', 'path', 'river', 'islet', 'falls']);
    for (const { coast, river } of islands) {
      inside(coast);
      if (river) inside(river);
    }
    for (const { x, y } of found) inside(`${x} ${y}`);
    expect(beyond).toBeUndefined();
  });

  it('shows no more than the walk has come to, and that the river comes from further on', () => {
    const { islands, found, beyond } = chartOf(['shore', 'path'], ['boat']);
    expect(islands.map(({ id }) => id)).toEqual(['shore', 'path']);
    expect(found.map(({ id }) => id)).toEqual(['boat']);
    expect(beyond!.x).toBeGreaterThan(60);
    // The islet has no name: what was found there says that they've been.
    expect(chartOf(['shore', 'path', 'river'], ['watch']).islands.map(({ id }) => id)).toContain(
      'islet',
    );
  });
});
