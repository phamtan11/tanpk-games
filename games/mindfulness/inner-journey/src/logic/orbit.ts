/**
 * The camera behind the Wanderer. The player turns it, it follows along, and it comes closer
 * rather than go into the ground, a trunk or a stone. No bob, no roll
 * (docs/inner-journey/technical-spec.md, "Camera"). Angles are as in walk.ts.
 */
import { closes, turned, type Land } from './walk.ts';

const DEGREE = Math.PI / 180;

/** In metres and radians. A pitch above 0 looks down. */
export const ORBIT = {
  distance: 5.5,
  /** Against something. Closer than this only when it stands right behind the Wanderer. */
  near: 2.2,
  far: 7,
  lowest: -12 * DEGREE,
  highest: 50 * DEGREE,
  pitch: 9 * DEGREE,
  /** What it looks at, above the feet. */
  height: 1.35,
} as const;

/** The camera keeps this far off everything. */
const CLEAR = 0.3;
const STEP = 0.2;

export interface Orbit {
  readonly yaw: number;
  readonly pitch: number;
  /** How far away it is now, after anything in its way. */
  readonly distance: number;
  /** What it looks at: it follows the Wanderer a moment later. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The way it's coming round to, since the player asked for it. */
  readonly round?: number | undefined;
}

export interface View {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface OrbitStep {
  /** How far the player turned it, in radians. */
  readonly turn: number;
  readonly tilt: number;
  /** The Wanderer's place, with the height of the ground. */
  readonly target: View;
  /** The way they face, when the player has just asked the camera to come round behind them. */
  readonly behind?: number | undefined;
  /** Follow softly. Off for a direct camera, and with reduced motion. */
  readonly smooth: boolean;
}

/** Where the camera is, for a distance from what it looks at. */
export const viewFrom = ({ x, y, z, yaw, pitch }: Orbit, distance: number): View => ({
  x: x + Math.sin(yaw) * Math.cos(pitch) * distance,
  y: y + Math.sin(pitch) * distance,
  z: z + Math.cos(yaw) * Math.cos(pitch) * distance,
});

const blocked = ({ terrain, obstacles }: Land, { x, y, z }: View): boolean =>
  y < terrain.height(x, z) + CLEAR ||
  obstacles.some(
    (rock) => y < rock.top + CLEAR && Math.hypot(x - rock.x, z - rock.z) < rock.radius + CLEAR,
  );

/** The longest clear line from what the camera looks at, up to a distance. */
export function clearDistance(land: Land, orbit: Orbit, wanted: number): number {
  for (let distance = STEP * 3; distance <= wanted; distance += STEP) {
    if (blocked(land, viewFrom(orbit, distance))) return distance - STEP;
  }
  return blocked(land, viewFrom(orbit, wanted)) ? wanted - STEP : wanted;
}

export function startOrbit(target: View, yaw: number): Orbit {
  const { x, y, z } = target;
  const { pitch, distance, height } = ORBIT;
  return { yaw, pitch, distance, x, y: y + height, z };
}

export function follow(land: Land, orbit: Orbit, step: OrbitStep, delta: number): Orbit {
  const { target, smooth } = step;
  // It goes on until it's there, or until the player looks somewhere else.
  let round = step.turn !== 0 || step.tilt !== 0 ? undefined : (step.behind ?? orbit.round);
  let yaw = turned(orbit.yaw + step.turn);
  let pitch = Math.min(ORBIT.highest, Math.max(ORBIT.lowest, orbit.pitch + step.tilt));
  if (round !== undefined) {
    const part = smooth ? closes(0.12, delta) : 1;
    yaw = turned(yaw + turned(round - yaw) * part);
    pitch += (ORBIT.pitch - pitch) * part;
    if (Math.abs(turned(round - yaw)) + Math.abs(ORBIT.pitch - pitch) < 0.01) round = undefined;
  }

  const part = smooth ? closes(0.12, delta) : 1;
  const next = {
    yaw,
    pitch,
    distance: orbit.distance,
    x: orbit.x + (target.x - orbit.x) * part,
    y: orbit.y + (target.y + ORBIT.height - orbit.y) * part,
    z: orbit.z + (target.z - orbit.z) * part,
    round,
  };
  const clear = clearDistance(land, next, ORBIT.distance);
  // In at once, out slowly: a tree going past doesn't make the picture pump.
  const distance =
    clear < orbit.distance
      ? clear
      : orbit.distance + (clear - orbit.distance) * closes(0.35, delta);
  return { ...next, distance };
}
