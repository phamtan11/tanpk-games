/**
 * Which thing the player means: the nearest one they face, and only one. Two things close to each
 * other never take turns: the one that's meant stays meant until another is clearly nearer
 * (docs/inner-journey/game-design.md, "Interactions").
 */
import type { Point } from '../content/river.ts';
import { turned, type Walker } from './walk.ts';

export interface Thing extends Point {
  readonly id: string;
  /** The size of what stands there: distance counts from its edge. */
  readonly radius?: number;
  /** Out of reach for someone who stands in the water: they'd have to climb up to it. */
  readonly dry?: boolean;
  /** From how far it can be used, if not from `REACH`. */
  readonly reach?: number;
}

/** Someone who looks around for something to use. */
export interface Looker extends Pick<Walker, 'x' | 'z' | 'facing'> {
  /** They stand in the water. */
  readonly wet?: boolean;
}

/**
 * From here on something can be reached, in metres. It's further than an arm, because the player
 * looks from some metres behind the Wanderer, who then covers what's right in front of them.
 */
export const REACH = 3.2;
/** A seat is large and never hidden, and from further away there can be a stone in the way to it. */
export const SEAT_REACH = 2.5;
/** Right at someone's feet it doesn't matter which way they face. */
const AT_FEET = 0.9;
/** How far to the side it may be: 80 degrees. */
const WIDE = (80 * Math.PI) / 180;
/** The one that's meant is as if this much nearer. */
const KEEP = 0.5;

export function nearest<T extends Thing>(
  things: readonly T[],
  { x, z, facing, wet = false }: Looker,
  meant?: string,
): T | undefined {
  let best: T | undefined;
  let least = Infinity;
  for (const thing of things) {
    if (thing.dry && wet) continue;
    const [dx, dz] = [thing.x - x, thing.z - z];
    const away = Math.max(0, Math.hypot(dx, dz) - (thing.radius ?? 0));
    const held = thing.id === meant;
    if (away > (thing.reach ?? REACH) + (held ? 0.3 : 0)) continue;
    const aside = Math.abs(turned(Math.atan2(-dx, -dz) - facing));
    if (away > AT_FEET && aside > WIDE + (held ? 0.25 : 0)) continue;
    // What's ahead comes before what's beside.
    const cost = away + 0.8 * (aside / Math.PI) - (held ? KEEP : 0);
    if (cost < least) [best, least] = [thing, cost];
  }
  return best;
}
