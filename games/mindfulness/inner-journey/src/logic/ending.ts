/**
 * The ending: someone sits by the pool, and the picture draws back until the whole river lies in
 * it, down to the shore where the walk began. Then the words come
 * (docs/inner-journey/game-design.md, "The ending"). It's only about seconds and places. The
 * clock is the meditations' own (meditation.ts), and world/rest.ts puts the camera there.
 */
import { GREAT_FALLS, SEAT } from '../content/river.ts';
import type { Look } from './leaf.ts';
import { smoothstep } from './noise.ts';

/** So long they sit facing the falls, before the picture turns to where they came from. */
export const RISES = 7.5;
/** When it has the whole river in it. */
export const RISEN = 25;
/** When the line comes up, and when the question joins it. */
export const LINE = 20;
export const ENDING = 28;

/** The way up: in front of the falls, over their edge, and a little back. */
const WAY = [
  { x: 1, y: 21, z: -152 },
  { x: -1.5, y: 36, z: -151 },
  { x: -1.5, y: 57, z: -151 },
  { x: 0.5, y: 58, z: -168 },
] as const;
/** What the picture turns to on the way: from whoever sits there to the river. */
const SEEN = [
  { x: SEAT.x - 1, y: 13, z: SEAT.z + 4 },
  { x: 2, y: 0, z: -87 },
] as const;

const bend = (key: 'x' | 'y' | 'z', t: number): number => {
  const [a, b, c, d] = WAY.map((one) => one[key]) as [number, number, number, number];
  const s = 1 - t;
  return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
};

/** Where the camera is after so many seconds of the ending, once it rises, and what it looks at. */
export function riseAt(seconds: number): Look {
  const t = smoothstep(RISES - 2, RISEN, seconds);
  // It has turned to the river before it's all the way up.
  const turned = smoothstep(0, 0.72, t);
  const [here, there] = SEEN;
  const mix = (key: 'x' | 'y' | 'z') => here[key] + (there[key] - here[key]) * turned;
  return {
    from: { x: bend('x', t), y: bend('y', t), z: bend('z', t) },
    to: { x: mix('x'), y: mix('y'), z: mix('z') },
  };
}

/** Whether a place is out in the open: in front of the falls, or above their edge. */
export const isClear = ({ y, z }: { readonly y: number; readonly z: number }): boolean =>
  z > GREAT_FALLS.z || y > GREAT_FALLS.top + 3;
