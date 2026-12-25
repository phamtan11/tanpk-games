import { describe, expect, it } from 'vitest';
import { ISLANDS, START } from '../src/content/river.ts';
import { createRng } from '../src/logic/noise.ts';
import {
  ORBIT,
  clearDistance,
  follow,
  startOrbit,
  viewFrom,
  type Orbit,
} from '../src/logic/orbit.ts';
import { createThicket } from '../src/logic/obstacles.ts';
import { standing } from '../src/logic/planting.ts';
import { createSurvey } from '../src/logic/survey.ts';
import { createTerrain } from '../src/logic/terrain.ts';
import { walk, type Land, type Walker } from '../src/logic/walk.ts';

const terrain = createTerrain(ISLANDS.shore);
const survey = createSurvey(terrain, { around: 264, rings: 70 });
const { obstacles } = standing('shore', survey, []);
const land = createThicket(terrain, obstacles);
const open: Land = createThicket(terrain);
const target = { x: START.x, y: terrain.height(START.x, START.z), z: START.z };
const at = (yaw: number): Orbit => startOrbit(target, yaw);
const run = (
  orbit: Orbit,
  step: Partial<Parameters<typeof follow>[2]>,
  seconds: number,
  on = open,
) => {
  for (let i = 0; i < seconds * 60; i += 1) {
    orbit = follow(on, orbit, { turn: 0, tilt: 0, target, smooth: true, ...step }, 1 / 60);
  }
  return orbit;
};

describe('the camera', () => {
  it('starts behind the Wanderer, a little above', () => {
    const { x, y, z } = viewFrom(at(0), ORBIT.distance);
    expect(x).toBeCloseTo(START.x);
    expect(z).toBeGreaterThan(START.z + 5);
    expect(y).toBeGreaterThan(target.y + ORBIT.height);
  });

  it('never looks up or down further than it may', () => {
    expect(run(at(0), { tilt: 0.2 }, 1).pitch).toBe(ORBIT.highest);
    expect(run(at(0), { tilt: -0.2 }, 1).pitch).toBe(ORBIT.lowest);
  });

  it('comes round behind them when asked, the short way', () => {
    // Asked once, as a key is: it still goes all the way, and then it's free again.
    const once = { turn: 0, tilt: 0, target, smooth: true, behind: -3 };
    const asked = follow(open, { ...at(3), pitch: ORBIT.highest }, once, 1 / 60);
    const orbit = run(asked, {}, 0.1);
    expect(Math.abs(orbit.yaw)).toBeGreaterThan(3);
    const there = run(asked, {}, 2);
    expect(there.yaw).toBeCloseTo(-3, 1);
    expect(there.pitch).toBeCloseTo(ORBIT.pitch, 1);
    expect(there.round).toBeUndefined();
    // Looking somewhere else stops it.
    expect(run(run(asked, { turn: 0.01 }, 0.1), {}, 1).yaw).toBeGreaterThan(3);
    expect(
      follow(open, at(1), { turn: 0, tilt: 0, target, behind: 0, smooth: false }, 1 / 60).yaw,
    ).toBe(0);
  });

  it('follows softly, or at once', () => {
    const away = { ...target, x: target.x + 1 };
    const soft = follow(open, at(0), { turn: 0, tilt: 0, target: away, smooth: true }, 1 / 60);
    expect(soft.x).toBeGreaterThan(target.x);
    expect(soft.x).toBeLessThan(target.x + 0.2);
    const direct = follow(open, at(0), { turn: 0, tilt: 0, target: away, smooth: false }, 1 / 60);
    expect(direct.x).toBe(away.x);
  });

  it('comes in at once for a stone behind it, and goes out slowly', () => {
    const wall: Land = {
      terrain,
      around: () => [{ x: START.x, z: START.z + 3, radius: 0.5, top: 9 }],
    };
    expect(clearDistance(wall, at(0), ORBIT.distance)).toBeLessThan(2.5);
    const near = follow(wall, at(0), { turn: 0, tilt: 0, target, smooth: true }, 1 / 60);
    expect(near.distance).toBeLessThan(2.5);
    const later = run(near, {}, 0.2);
    expect(later.distance).toBeGreaterThan(near.distance);
    expect(later.distance).toBeLessThan(ORBIT.distance - 0.5);
    expect(run(near, {}, 5).distance).toBeCloseTo(ORBIT.distance, 2);
    // A low stone can be looked over.
    const low: Land = {
      terrain,
      around: () => [{ x: START.x, z: START.z + 5, radius: 0.5, top: 0.6 }],
    };
    expect(clearDistance(low, { ...at(0), pitch: 0.4 }, ORBIT.distance)).toBe(ORBIT.distance);
  });

  // Five minutes of walking: slow on a busy machine.
  it(
    'is never in the ground, in a trunk or in a stone, along every edge of the shore',
    { timeout: 30_000 },
    () => {
      const rng = createRng('camera');
      let closest = Infinity;
      let close = 0;
      let frames = 0;
      let above = Infinity;
      let inside = 0;
      // All the way round, pressed against whatever is there: the rim, the deep water, the stones.
      for (const turn of [1, -1]) {
        let walker: Walker = { x: START.x, z: START.z, facing: 0, vx: 0, vz: 0 };
        let orbit = at(0);
        let yaw = 0;
        for (let i = 0; i < 4500; i += 1) {
          const out = Math.atan2(walker.z + 5, walker.x);
          const way = out + turn * (0.75 + 0.7 * Math.sin(i / 170) + 0.5 * Math.sin(i / 23));
          walker = walk(land, walker, { x: Math.cos(way), z: Math.sin(way), hurry: true }, 1 / 30);
          if (i % 60 === 0) yaw = (rng.next() - 0.5) * 0.12;
          orbit = follow(
            land,
            orbit,
            {
              turn: yaw,
              tilt: 0.02 * Math.sin(i / 90),
              target: { x: walker.x, y: terrain.height(walker.x, walker.z), z: walker.z },
              smooth: i % 2000 > 300,
            },
            1 / 30,
          );
          const eye = viewFrom(orbit, orbit.distance);
          above = Math.min(above, eye.y - terrain.height(eye.x, eye.z));
          for (const rock of obstacles) {
            if (eye.y < rock.top && Math.hypot(eye.x - rock.x, eye.z - rock.z) < rock.radius) {
              inside += 1;
            }
          }
          closest = Math.min(closest, orbit.distance);
          if (orbit.distance < 1) close += 1;
          frames += 1;
        }
      }
      expect(above).toBeGreaterThan(0.1);
      expect(inside).toBe(0);
      // So close that the Wanderer fades away is rare: with their back to a trunk.
      expect(closest).toBeGreaterThanOrEqual(0.4);
      expect(close / frames).toBeLessThan(0.02);
    },
  );
});
