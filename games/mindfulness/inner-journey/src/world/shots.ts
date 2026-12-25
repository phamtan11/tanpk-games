/**
 * Where the camera is: behind the Wanderer, at the title's view of the river, before a gate that's
 * opening, or with someone who sits by the water (rest.ts). From one to the next it glides, if
 * that's near. If it's far, or the player has asked for less motion, the picture fades out and
 * comes back somewhere else.
 */
import { Vector3, type PerspectiveCamera } from 'three';
import type { GateId } from '../content/ids.ts';
import { viewFrom, type Orbit } from '../logic/orbit.ts';
import { closes } from '../logic/walk.ts';
import type { RestShot, View } from './rest.ts';
import { LOOKOUTS } from './ways.ts';

export type Shot = 'title' | 'walk' | GateId | RestShot;

/** Seconds for a glide from the title, and for one to a gate and back; and for a fade. */
const GLIDE = 2.6;
const TURN = 1.5;
const FADE = 1.1;
/** The first part of a fade goes out, the rest comes back. */
const OUT = 0.4;
/** Further than this, in metres, it fades. */
const NEAR = 13;

/**
 * The view behind the title, for a wide screen and for a tall one. The words take one side of it,
 * so its middle is moved over to the other: `aside` and `up` are parts of the screen.
 */
const TITLE = {
  wide: { from: new Vector3(3.4, 1.8, 17.9), to: new Vector3(-0.4, 5.4, -40), aside: 0.13, up: 0 },
  tall: { from: new Vector3(3.3, 2, 20), to: new Vector3(-0.6, 5.4, -40), aside: 0, up: 0.21 },
} as const;
/** Beside someone who sits, words can take a side of the picture too. */
const BESIDE = { wide: { aside: -0.16, up: 0 }, tall: { aside: 0, up: 0.2 } } as const;
/** How quickly the picture moves over for them. */
const OVER = 0.3;
/** What the title's view needs shadows around. */
const FRONT = new Vector3(2, 0, 12);

export interface Shots {
  /** The one that's on, or on its way. */
  readonly shot: Shot;
  /** It has arrived. */
  readonly settled: boolean;
  /** Goes to another one. `atOnce` is without a glide or a fade. */
  go(shot: Shot, atOnce?: boolean): void;
  /** Puts the camera where it belongs now. Every frame. */
  update(delta: number, orbit: Orbit): void;
  /** Around which place the picture needs its shadows. */
  centre(walker: Vector3): Vector3;
}

export interface ShotsOptions {
  readonly camera: PerspectiveCamera;
  readonly canvas: HTMLCanvasElement;
  readonly ground: (x: number, z: number) => number;
  /** Less motion: it never glides. */
  readonly still: () => boolean;
  /** Where the camera is for someone who sits, and whether there are words beside them. */
  readonly rest: (shot: RestShot) => View | undefined;
  readonly beside: () => boolean;
  /** The picture is gone for a moment: whatever would show can be done now. */
  readonly onDark: (shot: Shot) => void;
}

const isRest = (shot: Shot): shot is RestShot =>
  /^(breathing|leaf|ending|rise|whole|drift)/.test(shot);

export function createShots(options: ShotsOptions): Shots {
  const { camera, canvas, ground, still, onDark } = options;
  let shot: Shot = 'title';
  let last: Shot = 'title';
  /** From the last one to this one: 0 to 1. */
  let part = 1;
  let fades = false;
  let dark = false;
  let orbit: Orbit | undefined;
  /** How far the picture has moved over for the words beside someone who sits, 0 to 1. */
  let beside = 0;
  const now = { from: new Vector3(), to: new Vector3() };
  const then = { from: new Vector3(), to: new Vector3() };

  const aim = (of: Shot, into: typeof now) => {
    if (of === 'title') {
      const { from, to } = camera.aspect < 1 ? TITLE.tall : TITLE.wide;
      into.from.copy(from);
      into.to.copy(to);
    } else if (of === 'walk') {
      if (!orbit) return;
      const { x, y, z } = viewFrom(orbit, orbit.distance);
      into.from.set(x, y, z);
      into.to.set(orbit.x, orbit.y, orbit.z);
    } else if (isRest(of)) {
      const view = options.rest(of);
      if (!view) return;
      into.from.copy(view.from);
      into.to.copy(view.to);
    } else {
      const { from, to } = LOOKOUTS[of];
      const [here, there] = [ground(from[0], from[2]), ground(to[0], to[2])];
      into.from.set(from[0], here + from[1], from[2]);
      // Between two islands there's no ground to be above of.
      into.to.set(to[0], (there < here - 20 ? here : there) + to[1], to[2]);
      // On a tall screen the gate wouldn't fit from there.
      if (camera.aspect < 1) into.from.lerp(into.to, -0.35);
    }
  };
  const veil = (much: number) => {
    canvas.style.opacity = much > 0 ? String(1 - much) : '';
    canvas.style.transition = much > 0 ? 'none' : '';
  };

  return {
    get shot() {
      return shot;
    },
    get settled() {
      return part === 1;
    },
    go(next, atOnce = false) {
      if (next === shot) return;
      const fading = fades && part < 1;
      if (fading && !atOnce && part < OUT) {
        // It's still going out: it only comes back somewhere else.
        shot = next;
        return;
      }
      // Turning back halfway, it goes on from where it is.
      const back = next === last && part < 1 && !fades;
      last = shot;
      shot = next;
      // Coming back from a fade, the next one starts as dark as it is now.
      const veiled = fading ? (OUT * (1 - part)) / (1 - OUT) : 0;
      part = back ? 1 - part : atOnce ? 1 : veiled;
      if (back) return;
      aim(last, then);
      aim(shot, now);
      fades = fading || still() || then.from.distanceTo(now.from) > NEAR;
      dark = false;
      if (atOnce) onDark(shot);
    },
    update(delta, next) {
      orbit = next;
      const seconds = fades ? FADE : last === 'title' || shot === 'title' ? GLIDE : TURN;
      part = Math.min(1, part + delta / seconds);
      aim(shot, now);
      let { from, to } = now;
      /** How much of the title's view is left, whose middle lies aside. */
      let titled = shot === 'title' ? 1 : 0;
      if (part < 1) {
        aim(last, then);
        if (fades) {
          if (part < OUT) {
            ({ from, to } = then);
            titled = last === 'title' ? 1 : 0;
          } else if (!dark) {
            dark = true;
            onDark(shot);
          }
          veil(part < OUT ? part / OUT : (1 - part) / (1 - OUT));
          // Out of sight, it can move over at once.
          if (part >= OUT) beside = options.beside() ? 1 : 0;
        } else {
          const t = part * part * (3 - 2 * part);
          from.lerpVectors(then.from, from, t);
          // A little higher on the way, over whatever lies between.
          if (last !== 'title' && shot !== 'title') from.y += 1.1 * Math.sin(Math.PI * t);
          to.lerpVectors(then.to, to, t);
          titled = shot === 'title' ? t : last === 'title' ? 1 - t : 0;
        }
      } else if (fades) {
        fades = false;
        veil(0);
      }
      camera.position.copy(from);
      camera.lookAt(to);
      const { clientWidth: width, clientHeight: height } = canvas;
      const wanted = options.beside() ? 1 : 0;
      beside += (wanted - beside) * closes(OVER, delta);
      if (Math.abs(wanted - beside) < 0.002) beside = wanted;
      if ((titled === 0 && beside === 0) || width === 0 || height === 0) {
        if (camera.view?.enabled) camera.clearViewOffset();
        return;
      }
      const [title, rest] =
        camera.aspect < 1 ? [TITLE.tall, BESIDE.tall] : [TITLE.wide, BESIDE.wide];
      camera.setViewOffset(
        width,
        height,
        -(title.aside * titled + rest.aside * beside) * width,
        (title.up * titled + rest.up * beside) * height,
        width,
        height,
      );
    },
    centre(walker) {
      const seen = fades && part < OUT ? last : shot;
      // From high above, too: whoever sits there has the longest shadow that can be made out.
      if (seen === 'walk' || (isRest(seen) && !seen.startsWith('drift'))) return walker;
      if (seen === 'title') return walker.distanceTo(FRONT) < 30 ? walker : FRONT;
      return now.to;
    },
  };
}
