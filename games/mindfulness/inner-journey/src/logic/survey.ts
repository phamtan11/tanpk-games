/**
 * The land, measured once at many places around its middle. The world draws its triangles between
 * these places, and plants stand on them, so nothing floats and nothing sinks in. Reading a place
 * in between is quick enough for every blade of grass.
 */
import { atOnce, type Slowly } from './slowly.ts';
import type { Terrain } from './terrain.ts';

export interface Detail {
  /** Places around the edge. Even, because the rock below has half as many. */
  readonly around: number;
  /** Places from the middle to the edge. */
  readonly rings: number;
}

export interface SurveyPoint {
  readonly height: number;
  readonly path: number;
  readonly sand: number;
  /** As in `Ground`: the water's depth, or how far above it, below 0. */
  readonly depth: number;
  /** How far out: 0 in the middle, 1 at the edge. Past 1 there's no land. */
  readonly out: number;
}

export interface Survey {
  readonly terrain: Terrain;
  readonly detail: Detail;
  readonly count: number;
  /** The middle first, then ring after ring outwards: x, y and z, three to a place. */
  readonly position: Float32Array;
  readonly path: Float32Array;
  readonly sand: Float32Array;
  readonly depth: Float32Array;
  /** Metres to the edge in each direction. */
  readonly reach: Float32Array;
  /** The number of a place: rings count from 1. */
  index(ring: number, i: number): number;
  at(x: number, z: number): SurveyPoint;
}

const TURN = Math.PI * 2;
const get = (values: Float32Array, i: number) => values[i] as number;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const createSurvey = (terrain: Terrain, detail: Detail): Survey =>
  atOnce(surveying(terrain, detail));

export function* surveying(terrain: Terrain, detail: Detail): Slowly<Survey> {
  const { around, rings } = detail;
  const { centre } = terrain.island;
  const count = 1 + rings * around;
  const position = new Float32Array(count * 3);
  const [path, sand, depth] = [0, 1, 2].map(() => new Float32Array(count)) as [
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const reach = Float32Array.from({ length: around }, (_, i) => terrain.reach((i / around) * TURN));
  const index = (ring: number, i: number) => 1 + (ring - 1) * around + (i % around);
  const measure = (n: number, x: number, z: number) => {
    const ground = terrain.at(x, z);
    position.set([x, ground.height, z], n * 3);
    path[n] = ground.path;
    sand[n] = ground.sand;
    depth[n] = ground.depth;
  };
  measure(0, centre.x, centre.z);
  for (let ring = 1; ring <= rings; ring += 1) {
    yield;
    for (let i = 0; i < around; i += 1) {
      const angle = (i / around) * TURN;
      const out = (get(reach, i) * ring) / rings;
      measure(index(ring, i), centre.x + Math.cos(angle) * out, centre.z + Math.sin(angle) * out);
    }
  }

  return {
    terrain,
    detail,
    count,
    position,
    path,
    sand,
    depth,
    reach,
    index,
    at(x, z) {
      const [dx, dz] = [x - centre.x, z - centre.z];
      const turn = ((Math.atan2(dz, dx) / TURN + 1) % 1) * around;
      const i = Math.floor(turn);
      const part = turn - i;
      const edge = mix(get(reach, i % around), get(reach, (i + 1) % around), part);
      const out = Math.hypot(dx, dz) / edge;
      const row = Math.min(rings - 1e-6, out * rings);
      const ring = Math.floor(row);
      const further = row - ring;
      // The four places around it: two on the ring inside, two on the ring outside.
      const a = ring === 0 ? 0 : index(ring, i);
      const b = ring === 0 ? 0 : index(ring, i + 1);
      const c = index(ring + 1, i);
      const d = index(ring + 1, i + 1);
      const from = (values: Float32Array, size = 1, offset = 0) =>
        mix(
          mix(get(values, a * size + offset), get(values, b * size + offset), part),
          mix(get(values, c * size + offset), get(values, d * size + offset), part),
          further,
        );
      return {
        height: from(position, 3, 1),
        path: from(path),
        sand: from(sand),
        depth: from(depth),
        out,
      };
    },
  };
}
