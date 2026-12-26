import { describe, expect, it } from 'vitest';
import {
  CLOTH_STEP,
  clothNormals,
  createCloth,
  hangCloth,
  stepCloth,
  turnCloth,
  type ClothStep,
} from '../src/logic/cloth.ts';

/** A curtain, one metre wide and one high, that hangs from its first two rows. */
const make = () => createCloth(9, 11, 2, (c, r) => [c / 8 - 0.5, 1.5 - r / 10, 0]);
const at = (values: Float32Array, n: number) =>
  [...values.slice(n * 3, n * 3 + 3)] as [number, number, number];
const given = (cloth: ReturnType<typeof make>, more: Partial<ClothStep> = {}): ClothStep => ({
  held: cloth.position.slice(0, cloth.held * 3),
  balls: new Float32Array(),
  floor: 0,
  wind: { x: 0, y: 0, z: 0 },
  ...more,
});
const run = (cloth: ReturnType<typeof make>, step: ClothStep, seconds: number) => {
  for (let i = 0; i < seconds / CLOTH_STEP; i += 1) stepCloth(cloth, step);
};
/** How much longer the longest thread is than it should be. */
const stretched = ({ position, columns, rows, down, along }: ReturnType<typeof make>) => {
  let most = 0;
  for (let n = 0; n < columns * rows; n += 1) {
    const [x, y, z] = at(position, n);
    const to = (other: number, length: number) => {
      const [ox, oy, oz] = at(position, other);
      most = Math.max(most, Math.hypot(x - ox, y - oy, z - oz) / length);
    };
    if (n + columns < columns * rows) to(n + columns, down[n]!);
    if (n % columns < columns - 1) to(n + 1, along[n]!);
  }
  return most;
};

describe('cloth', () => {
  it('hangs straight down when nothing moves', () => {
    const cloth = make();
    run(cloth, given(cloth), 3);
    const [x, y, z] = at(cloth.position, 10 * 9 + 4);
    expect(x).toBeCloseTo(0, 2);
    expect(y).toBeCloseTo(0.5, 1);
    expect(z).toBeCloseTo(0, 5);
    expect(stretched(cloth)).toBeLessThan(1.05);
  });

  it('blows with the wind, more at the hem', () => {
    const cloth = make();
    run(cloth, given(cloth, { wind: { x: 0, y: 0, z: 2 } }), 3);
    const middle = at(cloth.position, 5 * 9 + 4)[2];
    const hem = at(cloth.position, 10 * 9 + 4)[2];
    expect(middle).toBeGreaterThan(0.005);
    expect(hem).toBeGreaterThan(middle);
  });

  it('hangs shorter when it is gathered up, and just as long again after', () => {
    const cloth = make();
    const hem = () => at(cloth.position, 10 * 9 + 4)[1];
    run(cloth, given(cloth), 2);
    const long = hem();
    // Nobody gathers it at once: it would be flung over their shoulders.
    for (let i = 1; i <= 30; i += 1) run(cloth, given(cloth, { length: 1 - i / 100 }), 0.05);
    run(cloth, given(cloth, { length: 0.7 }), 3);
    // Nine rows hang free, of ten centimetres each.
    expect(hem()).toBeCloseTo(long + 0.3 * 0.9, 1);
    run(cloth, given(cloth), 3);
    expect(hem()).toBeCloseTo(long, 2);
  });

  it('stays outside the body, and above the ground', () => {
    const cloth = make();
    const balls = new Float32Array([0, 0.95, 0.02, 0.2]);
    run(cloth, given(cloth, { balls, floor: 0.7 }), 3);
    for (let n = cloth.held + 9; n < 99; n += 1) {
      const [x, y, z] = at(cloth.position, n);
      expect(Math.hypot(x, y - 0.95, z - 0.02)).toBeGreaterThan(0.17);
      expect(y).toBeGreaterThan(0.69);
    }
  });

  it('is never further from the shoulders than it’s long, even when it’s pulled away at once', () => {
    const cloth = make();
    const far = given(cloth);
    for (let i = 0; i < far.held.length; i += 3) far.held[i]! += 30;
    let longest = 0;
    for (let i = 0; i < 200; i += 1) {
      stepCloth(cloth, far);
      for (let n = cloth.held; n < 99; n += 1) {
        const [x, y, z] = at(cloth.position, n);
        const [tx, ty, tz] = at(cloth.position, 9 + (n % 9));
        longest = Math.max(longest, Math.hypot(x - tx, y - ty, z - tz) / cloth.reach[n]!);
      }
    }
    expect(longest).toBeLessThan(1.041);
  });

  it('hangs as it did after the fastest turn there is on the walk', () => {
    const cloth = make();
    const step = given(cloth);
    for (let i = 0; i < 90; i += 1) {
      for (let n = 0; n < step.held.length; n += 3) step.held[n]! += (i % 30 < 15 ? 1 : -1) * 0.043;
      stepCloth(cloth, step);
    }
    run(cloth, step, 4);
    expect(stretched(cloth)).toBeLessThan(1.06);
  });

  it('stays behind whoever turns round on the spot, and never goes through them', () => {
    // A cloak around half of a body, on its south side.
    const cloth = createCloth(13, 11, 2, (c, r) => {
      const angle = (c / 12 - 0.5) * Math.PI;
      return [Math.sin(angle) * 0.2, 1.5 - r / 10, Math.cos(angle) * 0.2];
    });
    const balls = new Float32Array([1.2, 1, 0.8, 0.6].flatMap((y) => [0, y, 0, 0.16]));
    const shape = cloth.position.slice(0, cloth.held * 3);
    const held = shape.slice();
    const step = { held, balls, floor: 0, wind: { x: 0, y: 0, z: 0 } };
    run(cloth, step, 2);
    let facing = 0;
    let wrong = 0;
    for (let i = 0; i < 90; i += 1) {
      // Half round in a quarter of a second, as on the walk.
      const angle = (Math.PI - facing) * (1 - 0.5 ** (CLOTH_STEP / 0.07));
      facing += angle;
      const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
      for (let n = 0; n < held.length; n += 3) {
        held[n] = shape[n]! * cos + shape[n + 2]! * sin;
        held[n + 2] = -shape[n]! * sin + shape[n + 2]! * cos;
      }
      turnCloth(cloth, 0, 0, angle);
      stepCloth(cloth, step);
      // The middle of the hem is where their back is, give or take a quarter of a turn.
      const [x, , z] = at(cloth.position, 10 * 13 + 6);
      if (x * sin + z * cos < 0) wrong += 1;
    }
    expect(wrong).toBe(0);
    expect(stretched(cloth)).toBeLessThan(1.06);
  });

  it('can be hung somewhere else at once, still', () => {
    const cloth = make();
    const points = cloth.position.map((value, i) => (i % 3 === 1 ? value + 5 : value));
    hangCloth(cloth, points);
    stepCloth(cloth, given(cloth, { floor: 5 }));
    expect(at(cloth.position, 98)[1]).toBeCloseTo(points[98 * 3 + 1]!, 2);
  });

  it('knows which way it faces', () => {
    const cloth = make();
    const normal = new Float32Array(cloth.position.length);
    clothNormals(cloth, normal);
    for (let n = 0; n < 99; n += 1)
      expect(at(normal, n).map((v) => Math.round(v * 1e4) / 1e4 + 0)).toEqual([0, 0, -1]);
  });
});
