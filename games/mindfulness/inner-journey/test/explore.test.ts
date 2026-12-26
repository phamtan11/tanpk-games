import { describe, expect, it } from 'vitest';
import {
  AREA_IDS,
  FRAGMENT_IDS,
  GATE_IDS,
  LINE_IDS,
  type AreaId,
  type GateId,
} from '../src/content/ids.ts';
import { texts } from '../src/content/index.ts';
import {
  CRYSTALS,
  FRAGMENTS,
  KEEPSAKES,
  SAFE,
  SEATS,
  STONES,
  WAYS,
  type CrystalId,
  type StoneId,
} from '../src/content/river.ts';
import {
  arrive,
  finish,
  hear,
  shownOf,
  startOf,
  trailOf,
  usable,
  use,
  type ThingId,
  type Trail,
} from '../src/logic/explore.ts';
import { openGates } from '../src/logic/gates.ts';
import {
  NOT_YET,
  PATIENCE,
  readingTime,
  wait,
  type Call,
  type Situation,
} from '../src/logic/guide.ts';
import { NOT_PUSHING, QUIET, TRIES, push, type Push } from '../src/logic/deep.ts';
import { SOLVED, UNTURNED } from '../src/logic/light.ts';
import { begin, emptySave, parseSave, type Chapter } from '../src/logic/save.ts';
import { atOnce, forAWhile, type Slowly } from '../src/logic/slowly.ts';
import { DARK, LIT, ORDER } from '../src/logic/stones.ts';

const NOW = new Date('2026-12-25T08:00:00.000Z');
const fresh = (): Trail => trailOf(begin(emptySave(), NOW).chapter!);
const with_ = (chapter: Partial<Chapter>): Trail => trailOf({ ...fresh().chapter, ...chapter });

/** Uses one thing after another. Each of them has to be there. */
const all = (trail: Trail, things: readonly ThingId[]) =>
  things.reduce((now, thing) => {
    const used = use(now, thing, NOW);
    expect(used, thing).toBeDefined();
    return used!.trail;
  }, trail);

/** The turns that bring one crystal from how it stands to where it should point. */
const turnsOf = (id: CrystalId): ThingId[] =>
  Array.from({ length: (SOLVED[id] - UNTURNED[id] + 8) % 8 }, () => `crystal-${id}` as const);
const THREE: ThingId[] = ORDER.map((id) => `stone-${id}` as const);
const LIGHT = (Object.keys(CRYSTALS) as CrystalId[]).flatMap(turnsOf);

describe('the walk', () => {
  it('can be walked from the first fragment to the falls, without a meditation', () => {
    let trail = fresh();
    expect(shownOf(trail).gates).toEqual([]);
    trail = all(trail, ['fragment-boat']);
    expect(shownOf(trail)).toMatchObject({ gates: ['stones'], lifted: 0.5 });
    trail = all(arrive(trail, 'path'), ['fragment-letter']);
    expect(shownOf(trail)).toMatchObject({ gates: ['stones', 'mist'], lifted: 1 });
    trail = all(arrive(trail, 'river'), THREE);
    expect(shownOf(trail).gates).toEqual(['stones', 'mist', 'bridge']);
    trail = all(trail, LIGHT);
    expect(shownOf(trail).gates).toEqual(GATE_IDS);
    trail = all(arrive(trail, 'falls'), ['fragment-cup']);
    expect(trail.chapter).toMatchObject({
      area: 'falls',
      visited: AREA_IDS,
      stones: true,
      light: true,
    });
  });

  it('goes on after a reload at every step, from the first to the last', () => {
    // What a page that closes leaves behind, and what the next one makes of it.
    const reload = (trail: Trail): Trail => {
      const save = { ...emptySave(), chapter: trail.chapter };
      const { chapter } = parseSave(JSON.parse(JSON.stringify(save)), NOW);
      expect(chapter).toEqual(trail.chapter);
      const next = trailOf(chapter!);
      expect(startOf(next)).toEqual(startOf(trail));
      expect(shownOf(next).gates).toEqual(shownOf(trail).gates);
      return next;
    };
    const steps: ((trail: Trail) => Trail)[] = [
      (trail) => hear(trail, 'shore'),
      (trail) => all(trail, ['fragment-boat']),
      (trail) => arrive(trail, 'path'),
      (trail) => all(trail, ['fragment-letter']),
      (trail) => all(trail, ['fragment-key']),
      (trail) => arrive(trail, 'river'),
      (trail) => all(trail, THREE),
      (trail) => all(trail, ['fragment-watch']),
      (trail) => all(trail, LIGHT),
      (trail) => arrive(trail, 'falls'),
      (trail) => all(trail, ['fragment-cup']),
      (trail) => finish(all(trail, ['seat-ending']), NOW),
    ];
    const { chapter } = steps.reduce((trail, step) => reload(step(trail)), reload(fresh()));
    expect(chapter).toMatchObject({ area: 'falls', stones: true, light: true });
    expect(chapter.fragments.map(({ id }) => id)).toEqual(FRAGMENT_IDS);
    expect(chapter.finished).toBe(NOW.toISOString());
  });

  it('keeps what was found, with its date, and it cannot be found twice', () => {
    const used = use(fresh(), 'fragment-boat', NOW)!;
    expect(used.did).toEqual({ kind: 'found', id: 'boat' });
    expect(used.trail.chapter.fragments).toEqual([{ id: 'boat', on: NOW.toISOString() }]);
    expect(use(used.trail, 'fragment-boat')).toBeUndefined();
    expect(use(fresh(), 'fragment-boat')?.trail.chapter.fragments).toHaveLength(1);
  });

  it('opens a gate only when its card is closed', () => {
    const trail = all(fresh(), ['fragment-boat']);
    expect(shownOf(trail, 'boat')).toMatchObject({
      found: ['boat'],
      held: 'boat',
      gates: [],
      lifted: 0,
    });
    expect(shownOf(trail)).not.toHaveProperty('held');
    // The mist only thins with the first one of the path: the second one's gate waits too.
    const two = all(trail, ['fragment-key']);
    expect(shownOf(two, 'key')).toMatchObject({ gates: ['stones'], lifted: 0.5 });
  });

  it('says what became of a touch, and only saves that the stones are solved', () => {
    let trail = with_({ area: 'river' });
    const touch = (id: StoneId) => {
      const { did, trail: next } = use(trail, `stone-${id}`)!;
      trail = next;
      return did;
    };
    expect(touch('leaf')).toEqual({ kind: 'touched', id: 'leaf', touch: 'wrong' });
    expect(touch('ripple')).toEqual({ kind: 'touched', id: 'ripple', touch: 'right' });
    expect(trail.chapter.stones).toBe(false);
    expect(trailOf(trail.chapter).stones).toBe(DARK);
    expect(touch('leaf')).toMatchObject({ touch: 'right' });
    expect(touch('wave')).toMatchObject({ touch: 'solved' });
    expect(trail.chapter.stones).toBe(true);
    // At rest from now on, and after a reload.
    expect(use(trail, 'stone-ripple')).toBeUndefined();
    expect(trailOf(trail.chapter).stones).toBe(LIT);
  });

  it('counts the crystals the light reaches, and keeps them once it arrives', () => {
    let trail = with_({ stones: true, area: 'river' });
    const lit = LIGHT.map((thing) => {
      const { did, trail: next } = use(trail, thing)!;
      trail = next;
      return did.kind === 'turned' ? [did.lit, did.solved] : undefined;
    });
    expect(lit.at(-1)).toEqual([3, true]);
    expect(lit.slice(0, -1).every((one) => one?.[1] === false)).toBe(true);
    expect(trail.chapter.light).toBe(true);
    expect(use(trail, 'crystal-first')).toBeUndefined();
    expect(trailOf(trail.chapter).turns).toBe(SOLVED);
    expect(trailOf(with_({}).chapter).turns).toBe(UNTURNED);
  });

  it('lets one look at what was left behind, and at a way while it is closed', () => {
    const trail = fresh();
    expect(use(trail, 'keepsake-swing')).toEqual({ trail, did: { kind: 'looked', id: 'swing' } });
    expect(use(trail, 'gate-stones')).toEqual({ trail, did: { kind: 'waits', id: 'stones' } });
    // Sitting down changes nothing about the walk, before or after.
    expect(use(trail, 'seat-leaf')).toEqual({ trail, did: { kind: 'sat', id: 'leaf' } });
    const later = all(trail, ['fragment-boat']);
    expect(use(later, 'gate-stones')).toBeUndefined();
    expect(use(later, 'gate-mist')?.did).toEqual({ kind: 'waits', id: 'mist' });
  });

  it('knows every thing on the map, once', () => {
    const ids = usable(fresh()).map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(
      [FRAGMENTS, STONES, CRYSTALS, KEEPSAKES, GATE_IDS, SEATS].reduce(
        (sum, some) => sum + Object.keys(some).length,
        0,
      ),
    );
    for (const id of GATE_IDS) {
      const { x, z } = usable(fresh()).find((one) => one.id === `gate-${id}`)!;
      expect({ x, z }).toEqual(WAYS[id].line[0]);
    }
    // When all is done, only what was left behind is still there to look at.
    const done = with_({
      fragments: FRAGMENT_IDS.map((id) => ({ id, on: NOW.toISOString() })),
      stones: true,
      light: true,
    });
    expect(usable(done).map(({ id }) => id)).toEqual([
      ...Object.keys(KEEPSAKES).map((id) => `keepsake-${id}`),
      ...Object.keys(SEATS).map((id) => `seat-${id}`),
    ]);
  });

  it('remembers areas and lines once, and saves nothing when nothing is new', () => {
    const trail = fresh();
    expect(arrive(trail, 'shore')).toBe(trail);
    const there = arrive(trail, 'path');
    expect(there.chapter).toMatchObject({ area: 'path', visited: ['shore', 'path'] });
    expect(arrive(there, 'shore').chapter.visited).toEqual(['shore', 'path']);
    const heard = hear(trail, 'shore');
    expect(shownOf(heard).heard).toEqual(['shore']);
    expect(hear(heard, 'shore')).toBe(heard);
  });

  it('goes on in the area it was left in, facing the way on', () => {
    for (const area of AREA_IDS) {
      const { x, z, facing } = startOf(with_({ area }));
      const { towards } = SAFE[area];
      expect({ x, z }).toEqual({ x: SAFE[area].x, z: SAFE[area].z });
      const far = Math.hypot(towards.x - x, towards.z - z);
      expect(x - Math.sin(facing) * far).toBeCloseTo(towards.x);
      expect(z - Math.cos(facing) * far).toBeCloseTo(towards.z);
    }
  });

  it('is never cut off by an edited save', () => {
    for (const area of AREA_IDS) {
      const { chapter } = parseSave({ chapter: { area } }, NOW);
      const { gates } = shownOf(trailOf(chapter!));
      // Every way that leads there is open.
      const needed: Record<AreaId, readonly GateId[]> = {
        shore: [],
        path: ['stones'],
        river: ['stones', 'mist'],
        falls: ['stones', 'mist', 'arch'],
      };
      expect(gates, area).toEqual(expect.arrayContaining([...needed[area]]));
      expect(gates).toEqual(openGates(chapter!));
    }
  });
});

describe('water too deep to wade', () => {
  const deep = { wants: true, speed: 0, deep: true };
  /** When it's said, in tenths of a second. */
  const over = (steps: number, now: (i: number) => Partial<Push> = () => ({})): number[] => {
    const said: number[] = [];
    let pushing = NOT_PUSHING;
    for (let i = 0; i < steps; i += 1) {
      const next = push(pushing, { ...deep, ...now(i) }, 0.1);
      pushing = next.pushing;
      if (next.says) said.push(i);
    }
    return said;
  };

  it('is spoken of once someone has really tried, and not again for a while', () => {
    const said = over(600);
    expect(said).toHaveLength(2);
    expect(said[0]! / 10).toBeCloseTo(TRIES, 0);
    expect((said[1]! - said[0]!) / 10).toBeCloseTo(QUIET, 0);
  });

  it('is left alone by whoever stands there, gets on, or is stopped by something else', () => {
    expect(over(600, () => ({ wants: false }))).toEqual([]);
    expect(over(600, () => ({ speed: 1.2 }))).toEqual([]);
    expect(over(600, () => ({ deep: false }))).toEqual([]);
    // Only just touching it now and then isn't trying.
    expect(over(600, (i) => ({ deep: i % 10 > 0 }))).toEqual([]);
  });
});

describe('the Guide', () => {
  const at = (more: Partial<Situation> = {}): Situation => ({
    area: 'shore',
    x: 2,
    z: 12,
    heard: [],
    trying: { stones: true, light: false },
    ...more,
  });
  /** What it comes for while someone stays somewhere, and when. */
  const over = (seconds: number, now: Situation): [number, Call][] => {
    const calls: [number, Call][] = [];
    let waiting = NOT_YET;
    let heard = now.heard;
    for (let t = 0; t < seconds; t += 0.1) {
      const next = wait(waiting, { ...now, heard }, 0.1);
      waiting = next.waiting;
      if (!next.call) continue;
      calls.push([Math.round(t), next.call]);
      if (next.call.speaks) heard = [...heard, next.call.line];
    }
    return calls;
  };

  it('greets once in each area that has a line, after its name is gone', () => {
    for (const area of ['shore', 'path', 'falls'] as const) {
      const calls = over(120, at({ area }));
      expect(calls.map(([, call]) => call)).toEqual([{ line: area, speaks: true }]);
      expect(calls[0]![0]).toBeGreaterThanOrEqual(4);
    }
    expect(over(60, at({ heard: ['shore'] }))).toEqual([]);
  });

  it('shows where to cross the river, to those who may not have been across', () => {
    const by = at({ area: 'river', x: -10, z: -75, heard: ['shore', 'path'] });
    expect(over(120, by).map(([, call]) => call)).toEqual([{ line: 'river', speaks: true }]);
    expect(over(120, { ...by, trying: { stones: false, light: true } })).toEqual([]);
    expect(over(120, { ...by, heard: ['river'] })).toEqual([]);
  });

  it('lets people try first, then speaks once, and later only shows the way', () => {
    const river = { area: 'river', heard: ['shore', 'path', 'river'] } as const;
    const stones = over(2 * PATIENCE.stones + 5, at({ ...river, ...STONES.leaf }));
    expect(stones.map(([, call]) => call)).toEqual([
      { line: 'stones', speaks: true },
      { line: 'stones', speaks: false },
    ]);
    expect(stones[0]![0]).toBeGreaterThanOrEqual(PATIENCE.stones - 1);
    const light = over(PATIENCE.light + 5, {
      ...at({ ...river, ...CRYSTALS.first }),
      trying: { stones: false, light: true },
    });
    expect(light.map(([, call]) => call)).toEqual([{ line: 'light', speaks: true }]);
  });

  it('never comes to a puzzle that is solved, or that nobody is at', () => {
    const river = { area: 'river', heard: ['shore', 'path', 'river'] } as const;
    const none = { stones: false, light: false };
    expect(over(200, at({ ...river, ...STONES.leaf, trying: none }))).toEqual([]);
    expect(over(200, at({ ...river, x: -12, z: -86 }))).toEqual([]);
  });

  it('counts the time in an area from the last time one came there', () => {
    const { waiting } = wait(NOT_YET, at(), 4);
    expect(waiting.here).toBe(4);
    expect(wait(waiting, at({ area: 'path' }), 1).waiting.here).toBe(0);
  });

  it('leaves every line there long enough to read it twice', () => {
    for (const language of ['en', 'vi'] as const) {
      const t = texts(language);
      const lines = [
        ...LINE_IDS.map((id) => t.guide[id]),
        ...Object.values(t.keepsakes),
        ...Object.values(t.closed),
        ...Object.values(t.deep),
        ...Object.values(t.opened),
      ];
      for (const line of lines) {
        const words = line.split(' ').length;
        // Three and a half words a second is a calm pace to read at.
        expect(readingTime(line), line).toBeGreaterThanOrEqual((2 * words) / 3.5);
        expect(readingTime(line), line).toBeLessThan(18);
      }
    }
  });
});

describe('work done slowly', () => {
  function* counting(to: number): Slowly<number> {
    let sum = 0;
    for (let i = 1; i <= to; i += 1) {
      sum += i;
      yield;
    }
    return sum;
  }
  it('comes to the same, all at once or a little at a time', () => {
    expect(atOnce(counting(4))).toBe(10);
    const work = counting(4);
    let steps = 0;
    while (!forAWhile(work, () => true)) steps += 1;
    expect(steps).toBe(4);
  });
  it('does as much as fits', () => {
    const work = counting(10);
    let left = 3;
    expect(forAWhile(work, () => (left -= 1) === 0)).toBe(false);
    expect(forAWhile(work, () => false)).toBe(true);
  });
});
