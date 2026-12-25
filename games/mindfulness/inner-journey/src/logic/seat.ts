/**
 * Sitting down somewhere, and getting up again. The Wanderer goes there by themselves, turns to
 * look at the water, and sits; nobody has to steer them onto a spot.
 */
import type { Point } from '../content/river.ts';
import { closes, turned, walk, type Land, type Walker } from './walk.ts';

export interface Sitter {
  readonly walker: Walker;
  /** How far they've sat down: 0 is standing, 1 is sitting. */
  readonly seated: number;
  /** How long they've been on their way to the seat, in seconds. */
  readonly since: number;
}

/** How long it takes to sit down and to get up, in seconds. */
export const DOWN = 2.2;
export const UP = 1.7;
/** Whatever was in the way: after this long they're brought there. */
const PATIENCE = 3;
/** Close enough to sit, in metres and radians. */
const THERE = 0.04;
const FACES = 0.06;

/** The way someone faces who looks from one place to another. */
export const facing = (from: Point, to: Point): number => Math.atan2(from.x - to.x, from.z - to.z);

/** One step of going to a seat and sitting down on it. */
export function sit(
  land: Land,
  { walker, seated, since }: Sitter,
  seat: Point & { readonly towards: Point },
  delta: number,
): Sitter {
  const [dx, dz] = [seat.x - walker.x, seat.z - walker.z];
  const away = Math.hypot(dx, dz);
  const late = since > PATIENCE;
  const next = { seated, since: since + delta };
  if (away > THERE && !late) {
    // Slower at the end, so that they come to a stop right there.
    const much = Math.min(1, 0.12 + 1.6 * away) / away;
    const now = walk(land, walker, { x: dx * much, z: dz * much, hurry: false }, delta);
    // The last step doesn't go past it.
    const left = Math.hypot(seat.x - now.x, seat.z - now.z);
    return { ...next, walker: left > away ? { ...now, x: walker.x, z: walker.z } : now };
  }
  const part = closes(late ? 0.12 : 0.05, delta);
  const aside = turned(facing(seat, seat.towards) - walker.facing);
  const still: Walker = {
    x: walker.x + dx * part,
    z: walker.z + dz * part,
    facing: turned(walker.facing + aside * closes(0.16, delta)),
    vx: walker.vx * (1 - closes(0.06, delta)),
    vz: walker.vz * (1 - closes(0.06, delta)),
  };
  const ready = seated > 0 || (Math.abs(aside) < FACES && away < 0.1);
  return { ...next, walker: still, seated: ready ? Math.min(1, seated + delta / DOWN) : 0 };
}

/** One step of getting up. At 0 they stand, and can walk. */
export const getUp = (seated: number, delta: number): number => Math.max(0, seated - delta / UP);
