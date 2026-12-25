/**
 * The land, as a function: how high it is at any place, what it's made of, how deep the water is,
 * and where the Wanderer can stand. The 3D world builds its ground from this same function, so
 * feet and ground always match, and all of it can be tested without a picture
 * (docs/inner-journey/technical-spec.md, "Terrain and walking").
 */
import type { Island } from '../content/river.ts';
import { createCourse, type Course } from './course.ts';
import { createNoise, layered, smoothstep } from './noise.ts';

/** The numbers the river carries along with it. */
export const RIVER_KEYS = ['half', 'level', 'depth', 'bank'] as const;
export type RiverKey = (typeof RIVER_KEYS)[number];

export interface Ground {
  readonly height: number;
  /** Metres to the edge of the island. Negative is out in the air. */
  readonly rim: number;
  /** How deep the water is here. 0 or less is dry land, and says how far above the water it is. */
  readonly depth: number;
  /** How much of the ground is path, and how much is sand, 0 to 1. */
  readonly path: number;
  readonly sand: number;
}

export interface Terrain {
  readonly island: Island;
  readonly river: Course<RiverKey> | undefined;
  /** The path, and its branch if it has one. */
  readonly paths: readonly Course<never>[];
  /** Metres from the island's middle to its edge, in a direction (radians, from x towards z). */
  reach(angle: number): number;
  /** Metres to the edge, roughly: exact enough within a few metres of it. */
  rim(x: number, z: number): number;
  height(x: number, z: number): number;
  at(x: number, z: number): Ground;
}

/** Half the width of the trodden part of a path. */
const PATH_HALF = 0.65;
/** Dry land without a river: as if the water were this far below. */
const NO_WATER = -10;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createTerrain(island: Island): Terrain {
  const { centre, half, low, high, hills, beaches } = island;
  const noise = createNoise(`inner-journey/${island.id}`);
  const river = island.river.length > 1 ? createCourse(island.river, RIVER_KEYS) : undefined;
  const paths = [island.path, island.branch ?? []]
    .filter((points) => points.length > 1)
    .map((points) => createCourse<never>(points, []));

  /** The coastline: an ellipse, pulled in and out by noise that joins up all the way around. */
  const coast = (cos: number, sin: number) =>
    0.87 +
    0.2 * layered(noise, 40 + 1.5 * cos, 40 + 1.5 * sin, 2) +
    0.06 * noise(80 + 5 * cos, 80 + 5 * sin);

  /** How far along its own radius a place is: 1 at the edge. */
  const rim = (x: number, z: number) => {
    const dx = (x - centre.x) / half.x;
    const dz = (z - centre.z) / half.z;
    const out = Math.hypot(dx, dz);
    if (out < 1e-6) return Math.min(half.x, half.z);
    const size = Math.hypot(x - centre.x, z - centre.z) / out;
    return (coast(dx / out, dz / out) - out) * size;
  };

  const land = (x: number, z: number, edge: number) => {
    let height = mix(low, high, layered(noise, x / 9, z / 9, 3));
    for (const hill of hills) {
      const out = Math.hypot(x - hill.x, z - hill.z) / hill.radius;
      if (out < 1) height += hill.height * (1 - out * out) ** 2;
    }
    // The edge is worn round.
    const worn = smoothstep(1.6, -0.2, edge);
    return height - 0.45 * worn * worn;
  };

  const at = (x: number, z: number): Ground => {
    const edge = rim(x, z);
    let height = land(x, z, edge);
    let trodden = 0;
    if (paths.length > 0) {
      const distance = Math.min(...paths.map((path) => path.nearest(x, z).distance));
      const ragged = PATH_HALF + 0.5 * (noise(x * 1.1, z * 1.1) - 0.5);
      trodden = smoothstep(ragged + 0.45, ragged - 0.2, distance);
      height -= 0.05 * trodden;
    }
    if (!river) return { height, rim: edge, depth: NO_WATER, path: trodden, sand: 0 };

    const { place, distance } = river.nearest(x, z);
    // The water's edge wavers a little, more where the bank is wide.
    const half = place.half + (noise(x * 0.55 + 9, z * 0.55) - 0.5) * (0.5 + 0.16 * place.bank);
    if (distance < half) {
      const across = distance / half;
      height = place.level - place.depth * (1 - across * across);
    } else {
      const up = smoothstep(0, place.bank, distance - half);
      // The first steps out of the water always go up, however low the land is.
      const slope = 0.09 * Math.min(1.5, distance - half);
      height = mix(place.level + slope, Math.max(height, place.level + slope), up);
    }
    // A beach is low and flat, and its sand reaches further than the bank's.
    let beach = 0;
    for (const spot of beaches) {
      const out = Math.hypot(x - spot.x, z - spot.z) / spot.radius;
      beach = Math.max(beach, smoothstep(1.05, 0.55, out + 0.35 * (noise(x / 3, z / 3) - 0.5)));
    }
    if (distance > half) {
      const flat = place.level + 0.05 + 0.034 * (distance - half) + 0.16 * noise(x / 4, z / 4);
      height = mix(height, Math.min(height, flat), beach);
    }
    const above = height - place.level;
    const near = smoothstep(place.bank + 1.6, place.bank * 0.5, distance - half);
    const sand = Math.max(
      beach,
      near * smoothstep(0.62, 0.2, above + 0.3 * (noise(x * 0.8, z * 0.8 + 5) - 0.5)),
    );
    return { height, rim: edge, depth: -above, path: trodden * (1 - sand), sand };
  };

  return {
    island,
    river,
    paths,
    rim,
    reach(angle) {
      // The ellipse's own angle for this direction.
      const dx = Math.cos(angle) / half.x;
      const dz = Math.sin(angle) / half.z;
      const out = Math.hypot(dx, dz);
      return coast(dx / out, dz / out) / out;
    },
    height: (x, z) => at(x, z).height,
    at,
  };
}
