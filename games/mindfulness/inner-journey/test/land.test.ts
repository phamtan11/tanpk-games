import { describe, expect, it } from 'vitest';
import { DRIFTWOOD, ISLANDS, ROCKS, START, TREES, type IslandId } from '../src/content/river.ts';
import { createCourse } from '../src/logic/course.ts';
import { createNoise, createRng, layered, smoothstep } from '../src/logic/noise.ts';
import { createThicket } from '../src/logic/obstacles.ts';
import { rimStones, standing, undergrowth, woods } from '../src/logic/planting.ts';
import { atOnce } from '../src/logic/slowly.ts';
import { createSurvey } from '../src/logic/survey.ts';
import { createTerrain } from '../src/logic/terrain.ts';
import {
  BODY,
  EDGE,
  HURRY,
  WADE,
  WALK,
  canStand,
  closes,
  turned,
  walk,
  type Walker,
} from '../src/logic/walk.ts';

const shore = createTerrain(ISLANDS.shore);
const survey = createSurvey(shore, { around: 264, rings: 70 });
const { bushes, obstacles } = standing('shore', survey, []);
const planted = { ...atOnce(undergrowth(survey, obstacles)), bushes, rim: rimStones(survey, 74) };
const land = createThicket(shore, obstacles);
const still = (x: number, z: number, facing = 0): Walker => ({ x, z, facing, vx: 0, vz: 0 });

describe('noise', () => {
  const noise = createNoise('test');

  it('is the same for the same seed, and different for another', () => {
    expect(createNoise('test')(3.7, -8.2)).toBe(noise(3.7, -8.2));
    expect(createNoise('another')(3.7, -8.2)).not.toBe(noise(3.7, -8.2));
  });

  it('stays from 0 to 1 and never jumps', () => {
    let last = noise(-20, -2);
    let [least, most, step] = [1, 0, 0];
    for (let x = -20; x < 20; x += 0.01) {
      const value = noise(x, 4 + x * 0.3);
      const deep = layered(noise, x, 2, 4);
      least = Math.min(least, value, deep);
      most = Math.max(most, value, deep);
      step = Math.max(step, Math.abs(value - last));
      last = value;
    }
    expect(least).toBeGreaterThanOrEqual(0);
    expect(most).toBeLessThanOrEqual(1);
    expect(step).toBeLessThan(0.05);
  });

  it('steps smoothly, in both directions', () => {
    expect([-1, 0, 0.5, 1, 2].map((x) => smoothstep(0, 1, x))).toEqual([0, 0, 0.5, 1, 1]);
    expect([0, 0.5, 1].map((x) => smoothstep(1, 0, x))).toEqual([1, 0.5, 0]);
  });
});

describe('a course', () => {
  const course = createCourse(
    [
      { x: 0, z: 0, wide: 1 },
      { x: 10, z: 0, wide: 3 },
      { x: 20, z: 10, wide: 2 },
    ],
    ['wide'],
  );

  it('goes through its points, in even steps', () => {
    expect(course.at(0)).toMatchObject({ x: 0, z: 0, wide: 1 });
    expect(course.at(1e9)).toMatchObject({ along: course.length, wide: 2 });
    expect(course.nearest(10, 0).distance).toBeLessThan(0.05);
    for (let along = 1; along < course.length; along += 1) {
      const [a, b] = [course.at(along - 1), course.at(along)];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.93);
      expect(Math.hypot(b.dx, b.dz)).toBeCloseTo(1, 1);
      expect(b.wide).toBeGreaterThanOrEqual(1);
      expect(b.wide).toBeLessThanOrEqual(3);
    }
  });

  it('finds the nearest place, as a search of all of it does, and says which side', () => {
    const rng = createRng('course');
    for (let i = 0; i < 200; i += 1) {
      const [x, z] = [rng.next() * 40 - 10, rng.next() * 40 - 15];
      let least = Infinity;
      for (let along = 0; along <= course.length; along += 0.05) {
        const at = course.at(along);
        least = Math.min(least, Math.hypot(at.x - x, at.z - z));
      }
      expect(course.nearest(x, z).distance).toBeCloseTo(least, 1);
    }
    expect(course.nearest(5, 2).side).toBe(1);
    expect(course.nearest(5, -2).side).toBe(-1);
  });

  it('needs two points', () => {
    expect(() => createCourse([{ x: 0, z: 0 }], [])).toThrow(RangeError);
  });
});

describe('the river', () => {
  it('runs downhill, on every island and from one to the next', () => {
    const order = ['falls', 'river', 'path', 'shore'] as const;
    let level = Infinity;
    for (const id of order) {
      for (const point of ISLANDS[id].river) {
        expect(point.level, id).toBeLessThanOrEqual(level);
        level = point.level;
      }
    }
  });

  it('stays in its bed: past its bank, all land is above the water', () => {
    for (let x = -26; x <= 26; x += 0.5) {
      for (let z = -31; z <= 21; z += 0.5) {
        const at = shore.at(x, z);
        const { place, distance } = shore.river!.nearest(x, z);
        if (at.rim < 0 || distance < place.half + 1.2) continue;
        expect(at.depth, `${x}, ${z}`).toBeLessThan(0);
      }
    }
  });
});

describe('the survey', () => {
  it('says what the land says, close to it', () => {
    const rng = createRng('survey');
    for (let i = 0; i < 400; i += 1) {
      const [x, z] = [(rng.next() - 0.5) * 40, -5 + (rng.next() - 0.5) * 40];
      if (shore.rim(x, z) < 0.5) continue;
      expect(Math.abs(survey.at(x, z).height - shore.height(x, z))).toBeLessThan(0.12);
    }
  });

  it('ends where the island ends', () => {
    for (let i = 0; i < 60; i += 1) {
      const angle = (i / 60) * Math.PI * 2;
      const edge = shore.reach(angle);
      const { centre } = ISLANDS.shore;
      const at = (out: number) =>
        [centre.x + Math.cos(angle) * out, centre.z + Math.sin(angle) * out] as const;
      expect(shore.rim(...at(edge))).toBeCloseTo(0, 5);
      expect(survey.at(...at(edge * 0.9)).out).toBeCloseTo(0.9, 1);
      expect(survey.at(...at(edge * 1.2)).out).toBeGreaterThan(1.1);
    }
  });
});

describe('what grows', () => {
  const { grass, reeds, flowers, ferns, pebbles, steps, rim } = planted;

  it('is the same for everyone', () => {
    const again = atOnce(undergrowth(survey, obstacles));
    expect(again.grass.length).toBe(grass.length);
    expect(again.grass[1234]).toEqual(grass[1234]);
  });

  it('covers the meadow, and leaves the path, the sand and the water free', () => {
    expect(grass.length).toBeGreaterThan(15_000);
    for (const list of [reeds, flowers, ferns, bushes, pebbles, steps, rim]) {
      expect(list.length).toBeGreaterThan(20);
    }
    const wrong = [...grass, ...flowers, ...ferns, ...bushes].filter(({ x, z }) => {
      const at = survey.at(x, z);
      return at.path >= 0.65 || at.sand >= 0.6 || at.depth >= 0.02;
    });
    expect(wrong).toEqual([]);
  });

  it('stands on the ground, and not in a trunk or a stone', () => {
    const wrong = [...grass, ...flowers, ...ferns].filter(
      ({ x, y, z }) =>
        Math.abs(y - survey.at(x, z).height) > 1e-5 ||
        obstacles.some((one) => Math.hypot(x - one.x, z - one.z) < one.radius * 0.9),
    );
    expect(wrong).toEqual([]);
  });

  it('keeps the way to the great falls open to the eye', () => {
    for (const id of ['path', 'river', 'falls'] as const) {
      const trees = woods(createSurvey(createTerrain(ISLANDS[id]), { around: 96, rings: 26 }), 900);
      expect(trees.length, id).toBeGreaterThan(12);
      for (const { x, z } of [...trees, ...TREES[id]]) {
        const sight =
          START.x + ((START.facing.x - START.x) * (START.z - z)) / (START.z - START.facing.z);
        expect(Math.abs(x - sight)).toBeGreaterThan(3.4);
      }
    }
  });

  it('puts no boulder in front of falling water', () => {
    for (const id of Object.keys(ISLANDS) as IslandId[]) {
      const terrain = createTerrain(ISLANDS[id]);
      const stones = rimStones(createSurvey(terrain, { around: 96, rings: 26 }), 34, 1.7);
      expect(stones.length, id).toBeGreaterThan(20);
      for (const { x, z, scale } of terrain.river ? stones : []) {
        const { place, distance } = terrain.river!.nearest(x, z);
        expect(distance - place.half, id).toBeGreaterThan(scale);
      }
    }
  });

  it('can be left without a path', () => {
    const bare = createSurvey(createTerrain(ISLANDS.islet), { around: 48, rings: 12 });
    expect(woods(bare, 200).length).toBeGreaterThan(3);
    expect(bare.at(42, -97)).toMatchObject({ path: 0, sand: 0 });
  });
});

describe('the walk', () => {
  /** Every place of a half-metre grid that can be walked to from the start. */
  const reached = new Set<string>();
  const key = (x: number, z: number) => `${x},${z}`;
  const next = [[START.x, START.z]] as [number, number][];
  while (next.length > 0) {
    const [x, z] = next.pop()!;
    if (reached.has(key(x, z)) || !canStand(land, x, z)) continue;
    reached.add(key(x, z));
    next.push([x + 0.5, z], [x - 0.5, z], [x, z + 0.5], [x, z - 0.5]);
  }
  const near = (x: number, z: number) => {
    const [cx, cz] = [Math.round(x * 2) / 2, Math.round(z * 2) / 2];
    for (let dx = -1; dx <= 1; dx += 0.5) {
      for (let dz = -1; dz <= 1; dz += 0.5) if (reached.has(key(cx + dx, cz + dz))) return true;
    }
    return false;
  };

  it('reaches the whole of the path, the lagoon, the knoll and the ford', () => {
    for (const { x, z } of ISLANDS.shore.path) expect(near(x, z), `${x}, ${z}`).toBe(true);
    expect(near(4, -15.6)).toBe(true);
    expect(near(13.5, -13)).toBe(true);
    // Across the water, where it's shallow.
    expect(near(-7, 12)).toBe(true);
    expect(near(-15, 6)).toBe(true);
    expect(near(-13, -9)).toBe(true);
    // That's 875 square metres.
    expect(reached.size).toBeGreaterThan(3500);
  });

  it('has nowhere to get stuck: from every place there’s a way on', { timeout: 30_000 }, () => {
    const stuck = [...reached].filter((place) => {
      const [x, z] = place.split(',').map(Number) as [number, number];
      return ![0, 1, 2, 3, 4, 5, 6, 7].some((n) => {
        const angle = (n * Math.PI) / 4;
        const wish = { x: Math.cos(angle), z: Math.sin(angle), hurry: false };
        let walker = still(x, z);
        for (let i = 0; i < 6; i += 1) walker = walk(land, walker, wish, 0.05);
        return Math.hypot(walker.x - x, walker.z - z) > 0.1;
      });
    });
    expect(stuck).toEqual([]);
  });

  it('never leaves the island, goes into deep water or through a stone, however it’s played', () => {
    const rng = createRng('wander');
    let [edge, deep, gap] = [Infinity, 0, Infinity];
    for (let trip = 0; trip < 12; trip += 1) {
      let walker = still(START.x, START.z);
      let way = rng.next() * Math.PI * 2;
      // Slow computers too: the loop's longest step is a twentieth of a second.
      const delta = trip % 2 ? 1 / 20 : 1 / 60;
      for (let i = 0; i < 900; i += 1) {
        if (i % 40 === 0) way += (rng.next() - 0.5) * 2;
        walker = walk(
          land,
          walker,
          { x: Math.cos(way), z: Math.sin(way), hurry: trip % 3 === 0 },
          delta,
        );
        const { rim, depth } = shore.at(walker.x, walker.z);
        edge = Math.min(edge, rim);
        deep = Math.max(deep, depth);
        for (const one of obstacles) {
          gap = Math.min(gap, Math.hypot(walker.x - one.x, walker.z - one.z) - one.radius);
        }
      }
    }
    expect(edge).toBeGreaterThanOrEqual(EDGE);
    expect(deep).toBeLessThanOrEqual(WADE);
    expect(gap).toBeGreaterThanOrEqual(BODY);
  });

  it('goes at a walk, hurries, and slows down in the water', () => {
    const speed = (from: Walker, hurry: boolean) => {
      let walker = from;
      for (let i = 0; i < 60; i += 1) walker = walk(land, walker, { x: 0, z: -1, hurry }, 1 / 60);
      return Math.hypot(walker.vx, walker.vz);
    };
    expect(speed(still(3, 15), false)).toBeCloseTo(WALK, 1);
    expect(speed(still(3, 15), true)).toBeCloseTo(HURRY, 1);
    expect(speed(still(-7, 16), false)).toBeLessThan(0.85 * WALK);
  });

  it('slides along an edge, and stands still when it can’t', () => {
    const { x, z } = ROCKS.shore.find((rock) => rock.x === 8.2)!;
    // A little beside the middle of the rock: round it.
    let walker = still(x + 0.3, z + 2);
    for (let i = 0; i < 240; i += 1)
      walker = walk(land, walker, { x: 0, z: -1, hurry: false }, 1 / 60);
    expect(walker.z).toBeLessThan(z - 0.5);
    // Out over the edge: to the edge and no further.
    walker = still(START.x, START.z);
    for (let i = 0; i < 1200; i += 1)
      walker = walk(land, walker, { x: 0, z: 1, hurry: true }, 1 / 60);
    expect(Math.hypot(walker.vx, walker.vz)).toBeLessThan(0.4);
    expect(shore.rim(walker.x, walker.z)).toBeLessThan(EDGE + 0.4);
  });

  it('stops soon after the player lets go, and turns to face the way', () => {
    let walker = still(3, 15);
    const west = { x: -1, z: 0, hurry: false };
    for (let i = 0; i < 40; i += 1) walker = walk(land, walker, west, 1 / 60);
    expect(walker.facing).toBeCloseTo(Math.PI / 2, 1);
    const from = walker.x;
    for (let i = 0; i < 60; i += 1)
      walker = walk(land, walker, { x: 0, z: 0, hurry: false }, 1 / 60);
    expect(walker).toMatchObject({ vx: 0, vz: 0 });
    expect(from - walker.x).toBeLessThan(0.4);
    expect(walk(land, walker, west, 0)).toBe(walker);
  });

  it('keeps the start, the trees and the driftwood apart', () => {
    expect(canStand(land, START.x, START.z)).toBe(true);
    for (const { x, z } of TREES.shore) expect(canStand(land, x, z)).toBe(false);
    expect(
      canStand(
        land,
        (DRIFTWOOD.from.x + DRIFTWOOD.to.x) / 2,
        (DRIFTWOOD.from.z + DRIFTWOOD.to.z) / 2,
      ),
    ).toBe(false);
  });
});

describe('easing', () => {
  it('closes half a gap in its time, whatever the frames', () => {
    expect(closes(0.5, 0.5)).toBeCloseTo(0.5);
    const left = (steps: number) => (1 - closes(0.2, 1 / steps)) ** steps;
    expect(left(10)).toBeCloseTo(left(1000), 6);
  });

  it('turns the short way', () => {
    expect(turned(Math.PI * 1.5)).toBeCloseTo(-Math.PI / 2);
    expect(turned(-7)).toBeCloseTo(-7 + 2 * Math.PI);
  });
});
