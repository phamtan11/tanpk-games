/**
 * Things that somebody made: what lies on the way with a memory in it, what was left behind on
 * the path, and the wood of the jetty. Their shapes are made in code (model.ts), and their
 * colours are the palette's.
 */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  Vector3,
  type ShaderMaterial,
} from 'three';
import { FRAGMENT_IDS, type FragmentId } from '../content/ids.ts';
import { FRAGMENTS, KEEPSAKES, TREES } from '../content/river.ts';
import { smoothstep } from '../logic/noise.ts';
import { ABOVE, SPARKS, ageOf } from '../logic/sparks.ts';
import { closes } from '../logic/walk.ts';
import { SHINE, type Glows } from './glows.ts';
import { createShadow, createSurface, type Air, type SurfaceOptions } from './materials.ts';
import { createModel, type Four, type Model, type Triple } from './model.ts';
import { ink } from './palette.ts';

const options = (shine: number) =>
  ({
    name: 'craft',
    uniforms: { uShine: { value: shine } },
    parameters: { side: DoubleSide },
    vertexHead: /* glsl */ `
attribute vec4 aTint;
varying vec3 vTint;
varying vec3 vOwn;
`,
    vertex: /* glsl */ `
  vTint = aTint.rgb;
  vOwn = position;
  world.xyz += windAt(world.xyz, aTint.a);
`,
    fragmentHead: /* glsl */ `
uniform float uShine;
varying vec3 vTint;
varying vec3 vOwn;
`,
    fragment: /* glsl */ `
  if (notTooNear(vWorld) < grain(gl_FragCoord.xy)) discard;
  if (!gl_FrontFacing) normalAt = -normalAt;
  // A little uneven everywhere, along the grain more than across it.
  float worn = texture2D(uNoise, vOwn.xz * vec2(0.9, 0.23) + vOwn.y * 0.6).g;
  colour = vTint * (0.8 + 0.36 * worn);
  thin = 0.25;
  if (uShine > 0.0) {
    // A memory is half light already, most of all around its outline.
    float rim = sq(1.0 - max(dot(normalAt, toEye), 0.0));
    float breath = 0.85 + 0.15 * sin(uTime * 1.7);
    glow = (vTint * 0.42 + uLanternLight * (0.1 + 0.55 * rim) * breath) * uShine;
  }
`,
  }) satisfies SurfaceOptions;

export interface Crafts {
  /** A mesh of a model that was painted with the colours in PAINT. */
  mesh(model: Model, name: string): Mesh<BufferGeometry, ShaderMaterial>;
  /** The same for something that shines by itself, and may be drawn over everything else. */
  memory(model: Model, name: string, over: boolean): Mesh<BufferGeometry, ShaderMaterial>;
  dispose(): void;
}

const four = ({ r, g, b }: Color, give = 0): Four => [r, g, b, give];
export const PAINT = {
  plank: four(ink('earth', 'mist', 0.28)),
  post: four(ink('earth', 'night', 0.35)),
  rope: four(ink('earth', 'gold', 0.42)),
  paper: four(ink('mist', 'gold', 0.14)),
  fold: four(ink('mist', 'earth', 0.24)),
  seal: four(ink('blossom', 'earth', 0.45)),
  brass: four(ink('gold', 'earth', 0.3)),
  dark: four(ink('night', 'earth', 0.3)),
  glaze: four(ink('river', 'mist', 0.45)),
  stem: four(ink('moss', 'night', 0.45)),
} as const satisfies Record<string, Four>;

export function createCrafts(air: Air): Crafts {
  const plain = options(0);
  const material = createSurface(air, plain);
  const shadow = createShadow(air, plain);
  const shining = createSurface(air, options(1));
  // It comes after everything else, clears the depth and is drawn on top: nothing stands before it.
  const onTop = createSurface(air, options(0.3));
  onTop.transparent = true;
  const meshes: Mesh<BufferGeometry, ShaderMaterial>[] = [];
  const add = (model: Model, name: string, by: ShaderMaterial) => {
    const mesh = new Mesh(model.build('aTint'), by);
    mesh.name = name;
    meshes.push(mesh);
    return mesh;
  };
  return {
    mesh(model, name) {
      const mesh = add(model, name, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = shadow;
      return mesh;
    },
    memory: (model, name, over) => add(model, name, over ? onTop : shining),
    dispose() {
      for (const { geometry } of meshes) geometry.dispose();
      for (const one of [material, shadow, shining, onTop]) one.dispose();
    },
  };
}

/** A sheet of paper folded into a boat: a hull, and the peak in its middle. */
function boat(): Model {
  const model = createModel();
  const [bow, stern]: readonly [Triple, Triple] = [
    [0, 0.13, 0.24],
    [0, 0.13, -0.24],
  ];
  const [front, back]: readonly [Triple, Triple] = [
    [0, 0, 0.13],
    [0, 0, -0.13],
  ];
  for (const s of [-1, 1]) {
    const rim: Triple = [0.085 * s, 0.1, 0];
    const way = (...corners: Triple[]) => model.face(...(s > 0 ? corners : corners.reverse()));
    model.paint(PAINT.paper);
    way(front, back, rim);
    way(back, stern, rim);
    way(bow, front, rim);
    // The inside of the hull, and the peak.
    model.paint(PAINT.fold);
    way(rim, stern, [0, 0.03, 0]);
    way(bow, rim, [0, 0.03, 0]);
    model.paint(PAINT.paper);
    way([0.028 * s, 0.04, 0.11], [0.028 * s, 0.04, -0.11], [0, 0.24, 0]);
  }
  return model;
}

/** An envelope, closed, with its seal. */
function letter(): Model {
  const model = createModel().paint(PAINT.paper).block([0.32, 0.012, 0.21], 0.003, 0);
  model.paint(PAINT.fold);
  const [y, w, d] = [0.0135, 0.155, 0.1];
  model.face([-w, y, -d], [0, y + 0.004, 0.02], [w, y, -d]);
  model.paint(PAINT.seal).at([0, y, 0.012]);
  return model.turned(
    [
      [0, 0],
      [0.026, 0],
      [0.022, 0.009],
      [0, 0.01],
    ],
    9,
  );
}

/** An old key: a ring, a shaft and two teeth. It stands on its teeth, half turned. */
function key(): Model {
  const model = createModel().paint(PAINT.brass);
  const ring = Array.from({ length: 13 }, (_, i): Triple => {
    const angle = (i / 12) * Math.PI * 2;
    return [Math.sin(angle) * 0.058, 0.225 + Math.cos(angle) * 0.058, 0];
  });
  model.stick(ring, 0.014, 6);
  model.stick(
    [
      [0, 0.168, 0],
      [0, 0, 0],
    ],
    0.014,
    7,
  );
  for (const [y, long] of [
    [0.012, 0.062],
    [0.048, 0.046],
  ] as const) {
    model.at([long / 2 + 0.006, y, 0]).block([long, 0.022, 0.016], 0.004, 0);
  }
  return model.at([0, 0.15, 0]).turned(
    [
      [0, 0],
      [0.022, 0],
      [0.022, 0.016],
      [0, 0.016],
    ],
    8,
  );
}

/** A pocket watch, open: its face with two hands, and the ring it hung from. */
function watch(): Model {
  const model = createModel().paint(PAINT.brass);
  model.at([0, 0.11, 0], 0, Math.PI / 2).turned(
    [
      [0, -0.02],
      [0.08, -0.02],
      [0.1, -0.006],
      [0.1, 0.012],
      [0.086, 0.02],
      [0.082, 0.012],
    ],
    20,
  );
  model.paint(PAINT.paper).turned(
    [
      [0.083, 0.012],
      [0, 0.013],
    ],
    20,
  );
  model.paint(PAINT.dark);
  for (const [turn, long] of [
    [0.5, 0.062],
    [-1.2, 0.044],
  ] as const) {
    model
      .at([0, 0.11, 0.0155], 0, 0, turn)
      .face([-0.004, 0, 0], [0.004, 0, 0], [0.002, long, 0], [-0.002, long, 0]);
  }
  for (let hour = 0; hour < 12; hour += 1) {
    model
      .at([0, 0.11, 0.015], 0, 0, (hour / 6) * Math.PI)
      .face([-0.0025, 0.066, 0], [0.0025, 0.066, 0], [0.0025, 0.076, 0], [-0.0025, 0.076, 0]);
  }
  const loop = Array.from({ length: 9 }, (_, i): Triple => {
    const angle = (i / 8) * Math.PI * 2;
    return [Math.sin(angle) * 0.022, 0.24 + Math.cos(angle) * 0.022, 0];
  });
  return model.at([0, 0, 0]).paint(PAINT.brass).stick(loop, 0.006, 5);
}

/** A cup without a handle, thrown by hand. */
function cup(): Model {
  return createModel()
    .paint(PAINT.glaze)
    .turned(
      [
        [0, 0],
        [0.045, 0],
        [0.05, 0.012],
        [0.072, 0.05],
        [0.084, 0.1],
        [0.086, 0.15],
        [0.079, 0.152],
      ],
      16,
    )
    .paint(PAINT.fold)
    .turned(
      [
        [0.079, 0.152],
        [0.076, 0.1],
        [0.058, 0.04],
        [0, 0.03],
      ],
      16,
    );
}

const MEMORIES: Readonly<Record<FragmentId, () => Model>> = { boat, letter, key, watch, cup };
/** How they lie before anyone comes: some of them don't stand by themselves. */
const LYING: Readonly<Record<FragmentId, { readonly lean: number; readonly turn: number }>> = {
  boat: { lean: 0, turn: 0.7 },
  letter: { lean: 0.32, turn: 1.9 },
  key: { lean: 0, turn: 0.4 },
  watch: { lean: 0, turn: 0.5 },
  cup: { lean: 0, turn: 0 },
};

/** Which way each is turned as its card opens, before it turns on. */
const FACING: Readonly<Record<FragmentId, number>> = {
  boat: 1.1,
  letter: 0,
  key: -0.5,
  watch: 0.4,
  cup: 0,
};

/** Where the card shows its thing: this far ahead of the camera, and this much larger. */
const HELD = { ahead: 1.5, large: 1.75 } as const;

/** From further away, in metres, only its light is seen. */
const SEEN = 40;

export interface Memories {
  readonly group: Group;
  /** The ones already found aren't there any more. One of them may be in the player's hands. */
  set(found: readonly FragmentId[], held: FragmentId | undefined): void;
  /** `hold` says where the card's thing hangs, so far ahead of the camera. */
  update(options: {
    /** Where they're looked at from. */
    readonly eye: Vector3;
    readonly delta: number;
    readonly time: number;
    readonly glows: Glows;
    readonly still: boolean;
    readonly hold: (ahead: number) => Vector3;
  }): void;
}

export function createMemories(crafts: Crafts, ground: (x: number, z: number) => number): Memories {
  const group = new Group();
  group.name = 'memories';
  let taken: readonly FragmentId[] = [];
  let held: FragmentId | undefined;
  /** How far the held one has come to the player's hands, and since when, in seconds. */
  let lift = 0;
  let since = 0;
  const all = FRAGMENT_IDS.map((id) => {
    const { x, z, up } = FRAGMENTS[id];
    const model = MEMORIES[id]();
    const home = new Vector3(x, ground(x, z) + up, z);
    const mesh = crafts.memory(model, `memory ${id}`, false);
    const shown = crafts.memory(model, `memory ${id} held`, true);
    shown.renderOrder = 10;
    shown.frustumCulled = false;
    shown.onBeforeRender = (renderer) => renderer.clearDepth();
    shown.visible = false;
    group.add(mesh, shown);
    return { id, mesh, shown, home, light: new Vector3() };
  });
  return {
    group,
    set(found, next) {
      if (next && next !== held) lift = since = 0;
      held = next;
      taken = found;
      for (const { id, shown } of all) shown.visible = id === held;
    },
    update({ eye, delta, time, glows, still, hold }) {
      for (const { id, mesh, shown, home, light } of all) {
        const { lean, turn } = LYING[id];
        const lies = !taken.includes(id);
        mesh.visible = lies && eye.distanceTo(home) < SEEN;
        if (lies) {
          const own = home.x * 0.7;
          const float = 0.05 + (still ? 0 : 0.028 * Math.sin(time * 1.1 + own));
          mesh.position.copy(home).y += float;
          mesh.rotation.set(
            lean,
            turn + (still ? 0 : 0.35 * Math.sin(time * 0.37 + own)),
            0,
            'YXZ',
          );
          mesh.scale.setScalar(1.25);
          const breath = 0.86 + 0.14 * Math.sin(time * 1.7 + own);
          glows.put(
            light.copy(mesh.position).setY(home.y + float + 0.12),
            1.15,
            SHINE.pale,
            0.7 * breath,
          );
          // Sparks go up from it one after another, to over the head of whoever walks straight
          // at it and hides it. Without motion they hang there.
          for (let i = 0; i < SPARKS; i += 1) {
            const age = ageOf(i, own, still ? undefined : time);
            const angle = i * 2.4 + (still ? 0 : time * 0.5) + own;
            const out = 0.16 * (1 + 0.6 * age);
            light.set(
              home.x + Math.sin(angle) * out,
              home.y + 0.1 + age * (ABOVE - FRAGMENTS[id].up),
              home.z + Math.cos(angle) * out,
            );
            const fades = smoothstep(0, 0.12, age) * smoothstep(1, 0.85, age);
            glows.put(light, 0.17 - 0.05 * age, SHINE.pale, 1.4 * fades);
          }
        }
        if (!shown.visible) continue;
        lift = still ? 1 : lift + (1 - lift) * closes(0.16, delta);
        const to = hold(HELD.ahead);
        shown.position.copy(home).lerp(to, lift);
        // Its middle is where the player looks, not its foot.
        shown.position.y -= 0.1 * HELD.large * lift;
        shown.scale.setScalar(1.25 + (HELD.large - 1.25) * lift);
        // It turns slowly in the hand. A letter only turns from side to side: its back is empty.
        since += delta;
        const upright = id === 'letter' ? 1.2 : 0.16;
        const swing = id === 'letter' ? 0.5 * Math.sin(since * 0.7) : since * 0.55;
        shown.rotation.set(
          lean + (upright - lean) * lift,
          // Towards whoever holds it.
          Math.atan2(eye.x - to.x, eye.z - to.z) + FACING[id] + (still ? 0 : swing),
          0,
          'YXZ',
        );
      }
    },
  };
}

/** What was left on the path: a swing, a chair and ribbons. */
export interface Keepsakes {
  readonly group: Group;
  update(time: number, gust: (x: number, z: number) => number): void;
}

export function createKeepsakes(
  crafts: Crafts,
  ground: (x: number, z: number) => number,
): Keepsakes {
  const group = new Group();
  group.name = 'keepsakes';

  // The swing hangs from the oak beside it.
  const { x, z } = KEEPSAKES.swing;
  const oak = TREES.path[0]!;
  const high = 3.9;
  const swing = new Group();
  const facing = Math.atan2(oak.x - x, oak.z - z) + Math.PI / 2;
  const hung = createModel().paint(PAINT.rope);
  for (const side of [-0.3, 0.3]) {
    hung.stick(
      [
        [side, 0, 0],
        [side * 0.96, -high + 0.52, 0],
      ],
      0.014,
      5,
    );
  }
  hung
    .paint(PAINT.plank)
    .at([0, -high + 0.47, 0])
    .block([0.78, 0.05, 0.27], 0.012, 0.006);
  swing.add(crafts.mesh(hung, 'swing'));
  swing.position.set(x, ground(x, z) + high, z);
  swing.rotation.order = 'YXZ';
  swing.rotation.y = facing;
  // The branch it's tied to.
  const reach = Math.hypot(oak.x - x, oak.z - z) + 0.7;
  const branch = createModel()
    .paint(PAINT.post)
    .stick(
      [
        [-0.62, 0.02, 0],
        [0.2, 0.06, 0.02],
        [reach * 0.55, -0.02, 0],
        [reach, -0.5, 0],
      ],
      0.085,
      7,
    );
  const bough = crafts.mesh(branch, 'swing branch');
  bough.position.copy(swing.position);
  bough.rotation.y = Math.atan2(-(oak.z - z), oak.x - x);
  group.add(swing, bough);

  // The chair looks out over the clouds, to the west.
  const seat = KEEPSAKES.chair;
  const chair = createModel().paint(PAINT.plank);
  chair.at([0, 0.44, 0]).block([0.48, 0.045, 0.46], 0.012, 0.004);
  for (const [px, pz] of [
    [-0.2, 0.19],
    [0.2, 0.19],
    [-0.2, -0.19],
    [0.2, -0.19],
  ] as const) {
    const back = pz < 0;
    chair
      .paint(PAINT.post)
      .at([px, -0.12, pz], 0, back ? -0.05 : 0)
      .block([0.046, back ? 1.12 : 0.57, 0.046], 0.008, 0.004);
  }
  for (const y of [0.66, 0.85]) {
    chair
      .paint(PAINT.plank)
      .at([0, y, -0.215 - 0.05 * (y - 0.4)], 0, -0.05)
      .block([0.4, 0.1, 0.026], 0.008, 0.004);
  }
  const old = crafts.mesh(chair, 'chair');
  old.position.set(seat.x, ground(seat.x, seat.z), seat.z);
  old.rotation.y = -Math.PI / 2 - 0.15;
  group.add(old);

  // Ribbons, tied into the low branches by whoever came past.
  const tree = KEEPSAKES.ribbons;
  const colours = [
    ink('lavender', 'mist', 0.25),
    ink('gold', 'mist', 0.3),
    ink('mist', 'river', 0.3),
  ];
  const ribbons = createModel();
  /** How far each corner gives way to the wind: more the further down it hangs. */
  const gives: number[] = [];
  for (let i = 0; i < 11; i += 1) {
    const angle = 0.4 + i * 2.39;
    const out = 1.05 + 0.75 * ((i * 0.37) % 1);
    const top = 3.75 + 0.7 * ((i * 0.61) % 1);
    const long = 1.3 + 0.7 * ((i * 0.83) % 1);
    const colour = colours[i % colours.length]!;
    const wide = 0.034;
    ribbons.at([Math.sin(angle) * out, top, Math.cos(angle) * out], angle * 1.7);
    const parts = 6;
    for (let n = 0; n < parts; n += 1) {
      const [t, u] = [n / parts, (n + 1) / parts];
      const bend = (s: number) => 0.05 * Math.sin(s * 5 + i);
      const [up, down] = [0.02 + 0.5 * t * long, 0.02 + 0.5 * u * long];
      gives.push(up, down, down, up, down, up);
      ribbons
        .paint(four(colour))
        .face(
          [-wide, -t * long, bend(t)],
          [-wide, -u * long, bend(u)],
          [wide, -u * long, bend(u)],
          [wide, -t * long, bend(t)],
        );
    }
  }
  const tied = crafts.mesh(ribbons, 'ribbons');
  gives.forEach((give, i) => tied.geometry.getAttribute('aTint').setW(i, give));
  tied.position.set(tree.x, ground(tree.x, tree.z), tree.z);
  group.add(tied);

  return {
    group,
    update(time, gust) {
      // It never quite hangs still, as if someone had only just got off.
      const push = gust(x, z);
      swing.rotation.x = (0.05 + 0.1 * push) * Math.sin(time * 1.55) + 0.03 * push;
    },
  };
}
