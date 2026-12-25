/**
 * Smooth noise on a plane, for hills, coastlines and where things grow. It's made from a seed with
 * whole-number arithmetic, so every player on every device gets the same river.
 */
import { seedFromString } from '@tanpk-games/platform';

/** Random numbers from a seed, for the parts of the game that don't know the platform. */
export { createRng, type Rng } from '@tanpk-games/platform';

/** A value from 0 to 1 that changes smoothly. One bump is about one unit wide. */
export type Noise = (x: number, z: number) => number;

const fade = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createNoise(seed: string): Noise {
  const salt = seedFromString(seed);
  /** The value at a whole-numbered corner. */
  const corner = (x: number, z: number) => {
    let h = salt ^ Math.imul(x, 0x27d4eb2d) ^ Math.imul(z, 0x165667b1);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967295;
  };
  return (x, z) => {
    const left = Math.floor(x);
    const top = Math.floor(z);
    const u = fade(x - left);
    const v = fade(z - top);
    return mix(
      mix(corner(left, top), corner(left + 1, top), u),
      mix(corner(left, top + 1), corner(left + 1, top + 1), u),
      v,
    );
  };
}

/** Several sizes of the same noise, each half as strong as the one before. Still 0 to 1. */
export function layered(noise: Noise, x: number, z: number, layers = 3): number {
  let sum = 0;
  let weight = 0;
  let size = 1;
  for (let layer = 0; layer < layers; layer += 1) {
    // A turn between the layers, so their grids never line up.
    sum += size * noise(x, z);
    weight += size;
    [x, z] = [1.62 * x + 1.18 * z + 17.3, 1.62 * z - 1.18 * x + 9.1];
    size *= 0.5;
  }
  return sum / weight;
}

/** 0 up to `from`, 1 after `to`, and a smooth step between. Works downwards as well. */
export function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return fade(t);
}
