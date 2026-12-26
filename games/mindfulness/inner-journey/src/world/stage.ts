/**
 * Everything on the way that isn't scenery: the ways and their gates, the memories, what was left
 * behind, the two puzzles, and the Guide. It shows how the walk stands (logic/explore.ts) and
 * says what happens in it.
 */
import { Group, Mesh, Sphere, Vector3, type PerspectiveCamera } from 'three';
import type { LineId } from '../content/ids.ts';
import { FORD, FRAGMENTS, KEEPSAKES, STONES, type StoneId } from '../content/river.ts';
import type { Shown } from '../logic/explore.ts';
import { NOT_YET, wait, type Call, type Situation, type Waiting } from '../logic/guide.ts';
import type { Landscape } from '../logic/landscape.ts';
import { astray } from '../logic/light.ts';
import { ORDER, TURN } from '../logic/stones.ts';
import type { Walker } from '../logic/walk.ts';
import { createCrafts, createKeepsakes, createMemories } from './crafts.ts';
import { createGlows, type Glows } from './glows.ts';
import { createGuide, type Stop } from './guide.ts';
import type { Air } from './materials.ts';
import type { Plants } from './plants.ts';
import { createRiddles } from './riddles.ts';
import { createWays } from './ways.ts';

export interface StageStep {
  readonly delta: number;
  readonly time: number;
  readonly camera: PerspectiveCamera;
  readonly walker: Walker;
  /** Less motion. */
  readonly still: boolean;
  /** The player walks: the Guide may come. */
  readonly walking: Situation | undefined;
}

export interface Stage {
  readonly group: Group;
  /** Every light of the picture. They're drawn by `update`, so put them there before it. */
  readonly glows: Glows;
  set(shown: Shown, atOnce: boolean): void;
  /** Whatever is still opening is done soon. */
  hurry(): void;
  update(step: StageStep): void;
  /** Where the Guide is, while it has something to show. */
  readonly guide: Vector3 | undefined;
  /** The Guide has said its line. */
  hush(): void;
  dispose(): void;
}

export interface StageOptions {
  readonly air: Air;
  readonly plants: Plants;
  readonly landscape: Landscape;
  /** The Guide comes. If it speaks, it stays until it's hushed. */
  onCall(call: Call): void;
  /** A stone speaks by itself. */
  onStone(id: StoneId): void;
}

/** Smaller than this in the picture, as a part of the distance, a thing isn't drawn. */
const SPECK = 0.018;
/** Ropes, ribbons and sticks are mostly air: they're lost from sight sooner. */
const THIN = 0.036;
/** Further away than this, in metres, it throws no shadow that anyone could see. */
const SHADOW = 34;

/** How long the Guide stays after it has shown the way without a word, in seconds. */
const SILENT = 3;

export function createStage({ air, plants, landscape, onCall, onStone }: StageOptions): Stage {
  const { valley, terrains } = landscape;
  const ground = valley.ground;
  const group = new Group();
  group.name = 'stage';
  const crafts = createCrafts(air);
  const glows = createGlows(air);
  const ways = createWays(air, valley, plants, crafts);
  const riddles = createRiddles(air, ground, plants, { speaks: onStone });
  const memories = createMemories(crafts, ground);
  const keepsakes = createKeepsakes(crafts, (x, z) => terrains.path.height(x, z));
  const guide = createGuide();
  group.add(ways.group, riddles.group, memories.group, keepsakes.group, glows.mesh);

  /** What stands still there: it needs no drawing where it's only a speck. */
  const standing: {
    readonly mesh: Mesh;
    readonly about: Sphere;
    readonly casts: boolean;
    readonly speck: number;
  }[] = [];
  group.updateMatrixWorld(true);
  for (const part of [ways.group, riddles.group, keepsakes.group]) {
    part.traverse((mesh) => {
      if (!(mesh instanceof Mesh) || !mesh.frustumCulled || mesh.material.transparent) return;
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      const own = (mesh as Mesh & { boundingSphere?: Sphere | null }).boundingSphere;
      const about = (own ?? mesh.geometry.boundingSphere!).clone().applyMatrix4(mesh.matrixWorld);
      const speck = part === keepsakes.group ? THIN : SPECK;
      standing.push({ mesh, about, casts: mesh.castShadow, speck });
    });
  }

  let shown: Shown | undefined;
  let waiting: Waiting = NOT_YET;
  /** Until when it stays without a word, in seconds. */
  let silent = 0;
  let speaking = false;
  const sight = new Vector3();

  /** A place above the ground. */
  const over = (x: number, z: number, up: number) => new Vector3(x, valley.height(x, z) + up, z);
  /** Ahead of the Wanderer, and a little to their right. */
  const ahead = ({ x, z, facing }: Walker, far: number, aside: number, up: number) => {
    const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
    const at = over(x - sin * far + cos * aside, z - cos * far - sin * aside, up);
    // Out over an edge there's no ground to be above of.
    at.y = Math.max(at.y, valley.height(x, z) + up - 1);
    return at;
  };

  const plan = (line: LineId, walker: Walker): Stop[] => {
    const beside: Stop = { at: ahead(walker, 3, 0.9, 1.75), seconds: 2.6 };
    switch (line) {
      case 'shore': {
        const { x, z } = FRAGMENTS.boat;
        return shown?.found.includes('boat')
          ? [beside]
          : [beside, { at: over(x, z, 1.5), seconds: 0 }];
      }
      case 'path': {
        const { x, z } = KEEPSAKES.chair;
        return [
          beside,
          { at: ahead(walker, 6, 0, 2), seconds: 1.5 },
          { at: over(x, z, 2), seconds: 0 },
        ];
      }
      case 'river': {
        const [here, there] = [FORD[0]!, FORD.at(-1)!];
        return [
          beside,
          { at: ahead(walker, 6, 0, 2), seconds: 1.5 },
          { at: over(here.x, here.z, 1.6), seconds: 1.5 },
          { at: over((here.x + there.x) / 2, (here.z + there.z) / 2, 1.6), seconds: 0 },
        ];
      }
      case 'stones':
        return [...ORDER, ...ORDER].map((id) => {
          const at = riddles.place(id).clone();
          at.x += 0.35 * Math.sign(STONES.leaf.x - at.x);
          at.y += 0.25;
          at.z += 0.7;
          return { at, seconds: TURN };
        });
      case 'light': {
        const id = shown && astray(shown.turns);
        const at = riddles.place(id ?? 'third').clone();
        at.y += 0.75;
        return [{ at, seconds: 4 }];
      }
      case 'falls':
        return [
          beside,
          { at: ahead(walker, 6, -1, 2.2), seconds: 1.5 },
          { at: over(3, -145, 2.6), seconds: 0 },
        ];
    }
  };

  return {
    group,
    glows,
    get guide() {
      return guide.leaving ? undefined : guide.at;
    },
    set(next, atOnce) {
      shown = next;
      ways.set(next.gates, next.lifted, atOnce);
      riddles.set(next, atOnce);
      memories.set(next.found, next.held);
    },
    hurry: () => ways.hurry(),
    hush() {
      if (!speaking) return;
      speaking = false;
      guide.leave();
    },
    update({ delta, time, camera, walker, still, walking }) {
      if (walking && !guide.at) {
        const next = wait(waiting, walking, delta);
        waiting = next.waiting;
        if (next.call) {
          const stops = plan(next.call.line, walker);
          speaking = next.call.speaks;
          silent = stops.reduce((sum, { seconds }) => sum + seconds + 0.6, SILENT);
          guide.visit(ahead(walker, 6.5, 1.6, 3.4), stops);
          onCall(next.call);
        }
      } else if (guide.at && !speaking) {
        silent -= delta;
        if (silent < 0) guide.leave();
      }
      ways.update(delta, glows);
      ways.look(camera);
      for (const { mesh, about, casts, speck } of standing) {
        const away = camera.position.distanceTo(about.center) - about.radius;
        mesh.visible = about.radius > speck * away;
        mesh.castShadow = casts && away < SHADOW;
      }
      riddles.update({ delta, time, glows, at: walker });
      keepsakes.update(time, air.gust);
      memories.update({
        eye: camera.position,
        delta,
        time,
        glows,
        still,
        hold(far) {
          // On a wide screen the words stand to its right, on a tall one below it.
          const high = Math.tan((camera.fov * Math.PI) / 360) * far;
          const wide = camera.aspect >= 1;
          sight.set(
            wide ? -0.34 * high * Math.min(camera.aspect, 1.7) : 0,
            wide ? 0.02 : 0.34 * high,
            -far,
          );
          return sight.applyMatrix4(camera.matrixWorld);
        },
      });
      guide.update(delta, time, glows, still);
      glows.settle();
    },
    dispose() {
      ways.dispose();
      riddles.dispose();
      crafts.dispose();
      glows.dispose();
    },
  };
}
