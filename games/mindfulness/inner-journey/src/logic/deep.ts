/**
 * Someone who keeps walking into water that's too deep is told so. The water stops them without a
 * word, so without this it looks like a wall (docs/inner-journey/game-design.md, "The Guide").
 */

/** How long they try before anything is said, in seconds. */
export const TRIES = 1.2;
/** How long it isn't said again. */
export const QUIET = 40;
/** Someone who still gets on faster than this, in metres per second, isn't stopped. */
const STOPPED = 0.5;

export interface Pushing {
  /** Seconds they've been trying, without a break. */
  readonly tried: number;
  /** Seconds until it may be said again. */
  readonly quiet: number;
}
export const NOT_PUSHING: Pushing = { tried: 0, quiet: 0 };

export interface Push {
  /** The player wants to go on. */
  readonly wants: boolean;
  /** How fast they come nearer to where they want to go, in metres per second. */
  readonly speed: number;
  /** The water there is too deep to stand in. */
  readonly deep: boolean;
}

export function push(
  { tried, quiet }: Pushing,
  { wants, speed, deep }: Push,
  delta: number,
): { readonly pushing: Pushing; readonly says: boolean } {
  const left = Math.max(0, quiet - delta);
  const sofar = wants && deep && speed < STOPPED ? tried + delta : 0;
  if (sofar < TRIES || left > 0) return { pushing: { tried: sofar, quiet: left }, says: false };
  return { pushing: { tried: 0, quiet: QUIET }, says: true };
}
