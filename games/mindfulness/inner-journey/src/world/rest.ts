/**
 * Someone sits by the river: what the two meditations and the ending look like in the world. It
 * takes the one that's on, as it stands, from the session, which keeps its clock
 * (logic/meditation.ts), and shows the light over the water or the leaf on its way, and where the
 * camera is for each (docs/inner-journey/game-design.md, "Meditation" and "The ending").
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { SEATS, type Point, type SeatId } from '../content/river.ts';
import { breathAt } from '../logic/breathing.ts';
import { ENDING, RISES, riseAt } from '../logic/ending.ts';
import type { Landscape } from '../logic/landscape.ts';
import { createDrift, waitAt, type Drift, type Look } from '../logic/leaf.ts';
import { isOver, type Meditation } from '../logic/meditation.ts';
import { closes } from '../logic/walk.ts';
import { SHINE, type Glows } from './glows.ts';
import { createShadow, createSurface, type Air, type SurfaceOptions } from './materials.ts';
import { createOrb } from './orb.ts';
import { ink } from './palette.ts';

/**
 * By the water for each of them; along with the leaf, and the places to wait for it; and up over
 * the falls for the ending, or at the top of that way at once.
 */
export type RestShot = SeatId | 'drift' | `drift-${number}` | 'rise' | 'whole';

export interface View {
  readonly from: Vector3;
  readonly to: Vector3;
}

export interface RestStep {
  readonly delta: number;
  readonly camera: PerspectiveCamera;
  readonly glows: Glows;
  /** Less motion. */
  readonly still: boolean;
}

export interface Rest {
  readonly group: Group;
  /** How the meditation stands now, or that there's none. */
  set(one: Meditation | undefined): void;
  /** The one the camera should be at. */
  shot(still: boolean): RestShot | undefined;
  view(shot: RestShot, tall: boolean): View;
  /** Words lie over a side of the picture: before it begins, and after. */
  readonly beside: boolean;
  /** How the breath stands, from 0 through full at a half to 1, while there's one to follow. */
  readonly breath: number | undefined;
  /** What stirs the water: under the light, or around the leaf. */
  readonly ripple: (Point & { readonly much: number }) | undefined;
  /** What the ears are with instead of the Wanderer. */
  readonly ears: Point | undefined;
  update(step: RestStep): void;
  dispose(): void;
}

const seen = ({ from, to }: Look): View => ({
  from: new Vector3(from.x, from.y, from.z),
  to: new Vector3(to.x, to.y, to.z),
});

const LEAF = {
  name: 'leaf',
  uniforms: {
    uLeaf: { value: ink('gold', 'earth', 0.12) },
    uTip: { value: new Color('#d9743f') },
    uVein: { value: ink('gold', 'mist', 0.55) },
  },
  parameters: { side: DoubleSide },
  vertexHead: 'attribute vec2 uv2_; varying vec2 vLeaf;',
  vertex: 'vLeaf = uv2_;',
  fragmentHead: /* glsl */ `
uniform vec3 uLeaf;
uniform vec3 uTip;
uniform vec3 uVein;
varying vec2 vLeaf;
`,
  fragment: /* glsl */ `
  if (!gl_FrontFacing) normalAt = -normalAt;
  // From the stem (0) to the tip (1), and out to both sides (-1 to 1).
  float side = abs(vLeaf.y);
  float vein = smoothstep(0.07, 0.02, side);
  float branch = fract((vLeaf.x - side * 0.26) * 7.0);
  vein = max(vein, 0.55 * smoothstep(0.13, 0.03, abs(branch - 0.5)) * smoothstep(0.02, 0.2, side));
  float spots = texture2D(uNoise, vLeaf * vec2(0.5, 0.3)).g;
  colour = mix(uLeaf, uTip, smoothstep(0.25, 1.0, vLeaf.x + 0.4 * (spots - 0.5) + 0.25 * side));
  colour = mix(colour, uVein, 0.55 * vein);
  thin = 0.75;
  glow = colour * 0.16;
`,
} satisfies SurfaceOptions;

/**
 * More than half a metre of leaf, from its stem to its tip along -z, its sides turned up a little.
 * It's far larger than life: it has to be found from the camera, for three minutes.
 */
function leafShape(): BufferGeometry {
  const [rows, columns] = [22, 6];
  /** The stem is this part of its length. */
  const stem = 0.2;
  const [position, normal, place, index]: [number[], number[], number[], number[]] = [
    [],
    [],
    [],
    [],
  ];
  const at = (t: number, side: number): Vector3 => {
    const blade = Math.max(0, (t - stem) / (1 - stem));
    // Widest before its middle, with a wavy edge, and a point at the end.
    const teeth = 1 + 0.07 * Math.sin(blade * 34) * Math.abs(side);
    const wide = 0.185 * Math.sin(Math.PI * blade ** 0.74) ** 0.86 * teeth + 0.007;
    const y = 0.045 * (2 * t - 0.9) ** 2 + 0.032 * side * side * Math.min(1, 6 * blade);
    return new Vector3(side * wide + 0.035 * Math.sin(2.6 * t), y, 0.32 - 0.64 * t);
  };
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c <= columns; c += 1) {
      const [t, side] = [r / rows, (c / columns) * 2 - 1];
      const here = at(t, side);
      const along = at(Math.min(1, t + 0.01), side).sub(at(Math.max(0, t - 0.01), side));
      const across = at(t, side + 0.01).sub(at(t, side - 0.01));
      position.push(...here.toArray());
      normal.push(...across.cross(along).normalize().toArray());
      place.push(Math.max(0, (t - stem) / (1 - stem)), side);
      if (r < rows && c < columns) {
        const a = r * (columns + 1) + c;
        const b = a + columns + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('uv2_', new BufferAttribute(new Float32Array(place), 2));
  geometry.setIndex(index);
  return geometry;
}

export function createRest(air: Air, { terrains, valley }: Landscape): Rest {
  const group = new Group();
  group.name = 'rest';

  // The light hangs over the first deep water in front of the seat.
  const { breathing, leaf: jetty } = SEATS;
  const over = new Vector3();
  {
    const { x, z, towards } = breathing;
    const long = Math.hypot(towards.x - x, towards.z - z);
    let far = 0;
    const at = () => ({
      x: x + ((towards.x - x) * far) / long,
      z: z + ((towards.z - z) * far) / long,
    });
    while (far < long && terrains.river.at(at().x, at().z).depth < 0.2) far += 0.2;
    far += 2.6;
    const { depth, height } = terrains.river.at(at().x, at().z);
    over.set(at().x, height + depth, at().z);
  }
  const orb = createOrb(air, over);

  const surface = createSurface(air, LEAF);
  const shadow = createShadow(air, LEAF);
  const leaf = new Mesh(leafShape(), surface);
  leaf.name = 'leaf';
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  leaf.customDepthMaterial = shadow;
  leaf.frustumCulled = false;
  leaf.visible = false;
  group.add(orb.group, leaf);

  let one: Meditation | undefined;
  let drift: Drift | undefined;
  /** How much of the light is there, and how full it is. */
  let there = 0;
  let full = 0;
  /** Seconds since it was over: the leaf goes on without anyone. */
  let after = 0;
  /** Where on its way the camera is, in seconds: it comes to rest when it's over. */
  let eye = 0;
  let pace = 1;
  let clock = 0;
  /** How long the ending has been going on. */
  let ending = 0;
  const shining_ = new Vector3();

  const leafAt = () => (one?.kind === 'leaf' ? one.active + after : 0);
  /** Behind someone who sits, over their shoulder, to what they look at. */
  const behind = (
    seat: Point & { readonly towards: Point },
    { back, aside, up }: { back: number; aside: number; up: number },
    to: Vector3,
    tall: boolean,
  ): View => {
    const long = Math.hypot(seat.towards.x - seat.x, seat.towards.z - seat.z);
    const [dx, dz] = [(seat.towards.x - seat.x) / long, (seat.towards.z - seat.z) / long];
    const y = valley.height(seat.x, seat.z);
    const far = back * (tall ? 1.35 : 1);
    return {
      from: new Vector3(seat.x - dx * far - dz * aside, y + up, seat.z - dz * far + dx * aside),
      to,
    };
  };

  return {
    group,
    set(next) {
      if (next?.kind === 'leaf' && one?.kind !== 'leaf') {
        drift ??= createDrift(terrains, valley.height);
        [after, pace] = [0, 1];
        eye = next.active;
      }
      if (next?.kind === 'breathing' && one?.kind !== 'breathing') full = 0;
      if (next?.kind === 'ending') ending = isOver(next) ? ENDING : next.active;
      one = next;
    },
    shot(still) {
      if (!one) return undefined;
      if (one.kind === 'ending') {
        if (ending < RISES) return 'ending';
        // Whoever skips the way up sees where it goes.
        return still || one.state === 'ended' ? 'whole' : 'rise';
      }
      if (one.kind === 'breathing' || one.state === 'ready') return one.kind;
      return still ? `drift-${waitAt(eye)}` : 'drift';
    },
    view(shot, tall) {
      if (shot === 'breathing') {
        const to = new Vector3(over.x, over.y + 1.45, over.z);
        return behind(breathing, { back: 3.3, aside: 1.75, up: 1.95 }, to, tall);
      }
      if (shot === 'ending') {
        const { x, z } = SEATS.ending;
        // A wide picture has less room under them.
        const to = new Vector3(x - 4.4, valley.height(x, z) + (tall ? 1.9 : 0.7), z - 8);
        const view = behind(SEATS.ending, { back: 5, aside: 1.9, up: 1.9 }, to, tall);
        // The bank rises behind them: from further back, the view goes over it.
        view.from.y = Math.max(view.from.y, valley.height(view.from.x, view.from.z) + 1.9);
        return view;
      }
      if (shot === 'rise') return seen(riseAt(ending));
      if (shot === 'whole') return seen(riseAt(ENDING));
      if (shot === 'leaf' || !drift) {
        const { x, z } = drift?.at(0) ?? jetty;
        const { towards } = jetty;
        const to = new Vector3(
          x + 0.25 * (towards.x - x),
          valley.height(jetty.x, jetty.z) + 0.3,
          z + 0.25 * (towards.z - z),
        );
        return behind(jetty, { back: 3.1, aside: 1.3, up: 1.95 }, to, tall);
      }
      return seen(shot === 'drift' ? drift.look(eye) : drift.wait(Number(shot.slice(6))));
    },
    get beside() {
      return one !== undefined && (one.state === 'ready' || isOver(one));
    },
    get breath() {
      if (one?.kind !== 'breathing' || one.state !== 'active') return undefined;
      const { way, full: much } = breathAt(one.active);
      return way === 'in' ? much / 2 : 1 - much / 2;
    },
    get ripple() {
      if (one?.kind === 'breathing')
        return { x: over.x, z: over.z, much: there * (0.1 + 0.22 * full) };
      if (one?.kind !== 'leaf' || !drift) return undefined;
      const { x, z } = drift.at(leafAt());
      return { x, z, much: 0.16 };
    },
    get ears() {
      if (one?.kind !== 'leaf' || one.state === 'ready' || !drift) return undefined;
      return drift.at(eye);
    },
    update({ delta, camera, glows, still }) {
      clock += delta;
      const breathes = one?.kind === 'breathing' && !isOver(one);
      there += ((breathes ? 1 : 0) - there) * closes(breathes ? 0.7 : 1.1, delta);
      const wanted = one?.kind === 'breathing' ? breathAt(one.active).full : 0;
      // Exactly in time while it's followed, and softly before and after.
      full = one?.state === 'active' ? wanted : full + (0 - full) * closes(0.8, delta);
      orb.update({ camera, there, full, still });

      const drifts = one?.kind === 'leaf' && drift;
      leaf.visible = Boolean(drifts);
      if (!drifts || !one) return;
      if (isOver(one)) {
        after += delta;
        pace *= 1 - closes(0.6, delta);
        eye += pace * delta;
      } else eye = one.active;
      const at = drifts.at(leafAt());
      const [bob, sway] = still
        ? [0, 0]
        : [0.012 * Math.sin(clock * 1.7), 0.07 * Math.sin(clock * 1.1 + 1)];
      leaf.position.set(at.x, at.y + 0.035 + bob, at.z);
      // Its stem goes first for a while, then its side: nobody steers it.
      const turn = still ? 0 : 0.9 * Math.sin(clock * 0.16) + 0.4 * Math.sin(clock * 0.37 + 2);
      const falling = Math.max(0, drifts.at(leafAt()).y - drifts.at(leafAt() + 0.2).y) / 0.2;
      leaf.rotation.set(
        sway - Math.min(0.9, 0.35 * falling),
        Math.atan2(-at.dx, -at.dz) + turn,
        0.06 * Math.sin(clock * 0.9),
        'YXZ',
      );
      shining_.copy(leaf.position).y += 0.12;
      glows.put(shining_, 0.85, SHINE.gold, 0.26);
    },
    dispose() {
      orb.dispose();
      leaf.geometry.dispose();
      surface.dispose();
      shadow.dispose();
    },
  };
}
