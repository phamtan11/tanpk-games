/**
 * The Guide as it's seen: a small light with a trail of sparks, about the size of an apple. It
 * comes from ahead, drifts from one place to the next, waits there, and goes up and away. When it
 * comes, and why, is decided in logic/guide.ts.
 */
import { Vector3 } from 'three';
import { closes } from '../logic/walk.ts';
import { SHINE, type Glows } from './glows.ts';

/** A place on its way, and how long it stays there, in seconds. */
export interface Stop {
  readonly at: Vector3;
  readonly seconds: number;
}

export interface Guide {
  /** Where it is, while it's there. */
  readonly at: Vector3 | undefined;
  /** It has said goodbye, and is on its way out. */
  readonly leaving: boolean;
  /** It comes, goes from stop to stop, and stays at the last one until it's let go. */
  visit(from: Vector3, stops: readonly Stop[]): void;
  /** It has said what it had to say. */
  leave(): void;
  /** Gone at once. */
  vanish(): void;
  update(delta: number, time: number, glows: Glows, still: boolean): void;
}

const SPARKS = 26;
/** Seconds between two sparks of the trail. */
const APART = 0.045;

export function createGuide(): Guide {
  const at = new Vector3();
  const goal = new Vector3();
  const speed = new Vector3();
  const trail = Array.from({ length: SPARKS }, () => new Vector3());
  let stops: readonly Stop[] = [];
  let stop = 0;
  let waited = 0;
  /** 0 is not there, 1 is all of it. */
  let bright = 0;
  let there = false;
  let leaving = false;
  let since = 0;

  return {
    get at() {
      return there ? at : undefined;
    },
    get leaving() {
      return leaving;
    },
    visit(from, next) {
      stops = next;
      [stop, waited] = [0, 0];
      leaving = false;
      if (there) return;
      there = true;
      at.copy(from);
      speed.set(0, 0, 0);
      for (const spark of trail) spark.copy(from);
    },
    leave() {
      leaving = true;
    },
    vanish() {
      there = false;
      bright = 0;
    },
    update(delta, time, glows, still) {
      if (!there) return;
      bright += ((leaving ? 0 : 1) - bright) * closes(leaving ? 0.7 : 0.35, delta);
      if (leaving && bright < 0.02) {
        there = false;
        return;
      }
      const here = stops[stop];
      if (here && at.distanceTo(here.at) < 0.7) {
        waited += delta;
        if (waited > here.seconds && stop < stops.length - 1) [stop, waited] = [stop + 1, 0];
      }
      const to = stops[stop]?.at ?? at;
      goal.copy(to);
      if (leaving) goal.y += 7;
      if (!still) {
        // It never holds quite still, and never hurries.
        goal.x += 0.22 * Math.sin(time * 1.3) + 0.1 * Math.sin(time * 2.9);
        goal.y += 0.16 * Math.sin(time * 1.7 + 1);
        goal.z += 0.22 * Math.cos(time * 1.1);
      }
      // A spring that's pulled gently and doesn't swing back.
      goal.sub(at).multiplyScalar(3.2);
      speed.multiplyScalar(Math.exp(-3.4 * delta)).addScaledVector(goal, delta);
      if (speed.length() > 5) speed.setLength(5);
      at.addScaledVector(speed, delta);

      since += delta;
      while (since > APART) {
        since -= APART;
        const last = trail.pop()!;
        trail.unshift(last.copy(at));
      }
      glows.put(at, 0.62, SHINE.gold, 1.15 * bright);
      glows.put(at, 0.2, SHINE.warm, 1.1 * bright);
      if (still) return;
      trail.forEach((spark, i) => {
        const age = i / SPARKS;
        // They sink and spread a little as they go out.
        spark.y -= delta * 0.12;
        glows.put(spark, 0.13 * (1 - 0.6 * age), SHINE.gold, 0.75 * bright * (1 - age) ** 1.6);
      });
    },
  };
}
