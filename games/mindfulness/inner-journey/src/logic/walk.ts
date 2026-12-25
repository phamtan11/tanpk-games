/**
 * How the Wanderer moves over the land. There's no physics engine: a place can be stood on or it
 * can't, and someone walking into an edge slides along it. Nobody falls off
 * (docs/inner-journey/technical-spec.md, "Terrain and walking").
 *
 * Directions are angles as Three.js has them: 0 looks north, along -z, and they grow
 * anticlockwise seen from above.
 */
import type { Ground } from './terrain.ts';

/** Something that can't be walked through: a trunk, a boulder. It's round, seen from above. */
export interface Obstacle {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  /** How high it reaches, for the camera: it can look over a stone, not through a trunk. */
  readonly top: number;
}

/** What feet need to know of a place: one island (terrain.ts), or all of them (valley.ts). */
export interface Footing {
  /** Metres to the nearest edge. */
  rim(x: number, z: number): number;
  height(x: number, z: number): number;
  at(x: number, z: number): Ground;
}

export interface Land {
  readonly terrain: Footing;
  /** What stands within a body's reach of a place, and maybe a little more. */
  around(x: number, z: number): readonly Obstacle[];
}

/** The Wanderer's own radius. */
export const BODY = 0.3;
/** They stay this far from the edge of the island. */
export const EDGE = 0.6;
/** Up to the shins, and no deeper. */
export const WADE = 0.35;
/** The steepest slope, as rise over run: 40 degrees. */
export const STEEP = Math.tan((40 * Math.PI) / 180);

/** In metres per second. */
export const WALK = 1.9;
export const HURRY = 3.8;

export interface Walker {
  readonly x: number;
  readonly z: number;
  /** The way they face. */
  readonly facing: number;
  /** Their speed over the ground, east and south. */
  readonly vx: number;
  readonly vz: number;
}

export interface Wish {
  /** Where the player wants to go: a direction whose length, up to 1, is how much. */
  readonly x: number;
  readonly z: number;
  readonly hurry: boolean;
}

const slope = (terrain: Footing, x: number, z: number): number => {
  const step = 0.2;
  return Math.hypot(
    (terrain.height(x + step, z) - terrain.height(x - step, z)) / (2 * step),
    (terrain.height(x, z + step) - terrain.height(x, z - step)) / (2 * step),
  );
};

export function canStand({ terrain, around }: Land, x: number, z: number): boolean {
  const { rim, depth } = terrain.at(x, z);
  return (
    rim >= EDGE &&
    depth <= WADE &&
    slope(terrain, x, z) <= STEEP &&
    around(x, z).every((rock) => Math.hypot(x - rock.x, z - rock.z) >= rock.radius + BODY)
  );
}

/** The nearest place that keeps to the limits, for one just outside them. */
function keepIn({ terrain, around }: Land, x: number, z: number): { x: number; z: number } {
  // How far inside each limit a place is: the edge of the island, and the deep water.
  const limits = [
    (px: number, pz: number) => terrain.rim(px, pz) - EDGE,
    (px: number, pz: number) => WADE - terrain.at(px, pz).depth,
  ];
  for (let round = 0; round < 4; round += 1) {
    let moved = false;
    for (const inside of limits) {
      const now = inside(x, z);
      if (now >= 0) continue;
      // Straight back over the limit: along the way it changes fastest, as far as it's missed.
      const step = 0.05;
      const gx = (inside(x + step, z) - inside(x - step, z)) / (2 * step);
      const gz = (inside(x, z + step) - inside(x, z - step)) / (2 * step);
      const steepness = gx * gx + gz * gz;
      if (steepness < 1e-6) continue;
      const back = Math.min(0.5 / Math.sqrt(steepness), (0.002 - now) / steepness);
      x += gx * back;
      z += gz * back;
      moved = true;
    }
    for (const rock of around(x, z)) {
      const reach = rock.radius + BODY;
      const [dx, dz] = [x - rock.x, z - rock.z];
      const distance = Math.hypot(dx, dz);
      if (distance >= reach) continue;
      const out = (reach + 0.001) / (distance || 1);
      x = rock.x + (distance ? dx : 1) * out;
      z = rock.z + dz * out;
      moved = true;
    }
    if (!moved) break;
  }
  return { x, z };
}

/** How far aside a step may turn along steep ground, in radians, the least first. */
const ASIDE = [0.35, 0.7, 1.05, 1.4];

/**
 * A step that ends on steep ground goes along it instead, as far as it still leads where it was
 * meant to. `side` is the one to try first: whoever goes round something keeps going round it.
 */
function along(land: Land, { x, z }: Walker, dx: number, dz: number, side: number) {
  for (const angle of ASIDE) {
    for (const turn of [angle * side, -angle * side]) {
      const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
      const less = Math.cos(angle);
      const next = keepIn(land, x + (dx * cos - dz * sin) * less, z + (dx * sin + dz * cos) * less);
      if (canStand(land, next.x, next.z)) return next;
    }
  }
  return { x, z };
}

/** The part of a gap that's closed in a time, when half of it closes every `half` seconds. */
export const closes = (half: number, delta: number): number => 1 - 0.5 ** (delta / half);

/** An angle from -π to π. */
export const turned = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

/** One step of the walk. `delta` is in seconds, and short: the loop never gives more than 1/20. */
export function walk(land: Land, walker: Walker, wish: Wish, delta: number): Walker {
  if (delta <= 0) return walker;
  const { x, z } = walker;
  const size = Math.hypot(wish.x, wish.z);
  const wanted = size > 0.05 ? Math.min(1, size) : 0;

  // The water holds the feet a little.
  const depth = Math.max(0, land.terrain.at(x, z).depth);
  const pace = (wish.hurry ? HURRY : WALK) * (1 - 0.4 * Math.min(1, depth / WADE)) * wanted;
  const ease = closes(wanted ? 0.09 : 0.07, delta);
  let vx = walker.vx + ((wanted ? (wish.x / size) * pace : 0) - walker.vx) * ease;
  let vz = walker.vz + ((wanted ? (wish.z / size) * pace : 0) - walker.vz) * ease;
  if (!wanted && Math.hypot(vx, vz) < 0.02) [vx, vz] = [0, 0];

  let next = { x, z };
  if (vx !== 0 || vz !== 0) {
    next = keepIn(land, x + vx * delta, z + vz * delta);
    if (!canStand(land, next.x, next.z)) {
      const side = wish.x * walker.vz - wish.z * walker.vx < 0 ? -1 : 1;
      next = along(land, walker, vx * delta, vz * delta, side);
    }
    // What was really walked: someone pushing against a rock stands still.
    vx = (next.x - x) / delta;
    vz = (next.z - z) / delta;
  }

  // They turn to where the player points, not to where an edge pushes them.
  const facing = wanted
    ? walker.facing + turned(Math.atan2(-wish.x, -wish.z) - walker.facing) * closes(0.07, delta)
    : walker.facing;
  return { ...next, facing: turned(facing), vx, vz };
}
