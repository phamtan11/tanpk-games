/**
 * The ways between the islands, and what keeps them closed: stones that rise out of the lagoon,
 * stairs in the mist, a bridge of light, the arch behind its vines, and the jetty. Where they run
 * and how high they are comes from logic/valley.ts, so feet and steps agree.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  Vector3,
  Vector4,
  type Camera,
  type Color,
  type ShaderMaterial,
} from 'three';
import { GATE_IDS, type GateId } from '../content/ids.ts';
import { ARCH, FORD } from '../content/river.ts';
import { createRng, smoothstep } from '../logic/noise.ts';
import { ARCH_FEET } from '../logic/obstacles.ts';
import { FORD_DRY, stoneCount, type Built, type Valley } from '../logic/valley.ts';
import { closes } from '../logic/walk.ts';
import { createClouds, type Puff } from './clouds.ts';
import { PAINT, type Crafts } from './crafts.ts';
import { SHINE, shining, type Glows } from './glows.ts';
import type { Air } from './materials.ts';
import { createModel, type Model, type Triple } from './model.ts';
import { ink } from './palette.ts';
import type { Plants } from './plants.ts';

/** Cut stone: how mossy it is, how high the water stands on it (never), and how broken it looks. */
const CUT = [0.55, -100, 0.15, 0] as const;
const WORN = [0.9, -100, 0.3, 0] as const;

/** How long each gate takes to open, in seconds. */
const OPENING: Readonly<Record<GateId, number>> = {
  stones: 4.4,
  mist: 3.6,
  bridge: 4.2,
  arch: 4.8,
};

/** From where a gate is seen best as it opens, and where one looks: heights above the ground. */
export const LOOKOUTS: Readonly<
  Record<GateId, { readonly from: Triple; readonly to: Triple; readonly seconds: number }>
> = {
  stones: { from: [9.4, 3, -12.6], to: [-3, 1.4, -23.4], seconds: 5.2 },
  mist: { from: [-3.4, 2.6, -53.4], to: [-7.2, 2.4, -66], seconds: 4.6 },
  bridge: { from: [20, 3.2, -92.4], to: [31.6, 0.4, -93.6], seconds: 5 },
  arch: { from: [10.4, 2.1, -100.2], to: [7.8, 2, -109], seconds: 5.4 },
};

export interface Ways {
  readonly group: Group;
  /** Which gates are open, and how far the mist on the stairs has lifted. Without `atOnce`, they open. */
  set(open: readonly GateId[], lifted: number, atOnce: boolean): void;
  /** Lets whatever is still opening be done soon. */
  hurry(): void;
  update(delta: number, glows: Glows): void;
  /** The clouds in it need the camera's place. */
  look(camera: Camera): void;
  dispose(): void;
}

/** A stone that hangs in the air: flat on top, and coming to a point below, like the islands. */
function steppingStone(): Model {
  const model = createModel().paint([0.75, -100, 0.5, 0]);
  const sides = 9;
  const rng = createRng('inner-journey/stepping-stone');
  const uneven = Array.from({ length: sides }, () => 0.9 + 0.2 * rng.next());
  const ring = (radius: number, y: number): Triple[] =>
    uneven.map((part, i) => {
      const angle = ((i + (y < -0.2 ? 0.3 : 0)) / sides) * Math.PI * 2;
      return [Math.sin(angle) * radius * part, y, Math.cos(angle) * radius * part];
    });
  const rings = [
    ring(0.49, 0),
    ring(0.55, -0.06),
    ring(0.5, -0.24),
    ring(0.28, -0.56),
    ring(0.06, -0.92),
  ];
  model.face(...rings[0]!);
  rings.forEach((upper, r) => {
    const lower = rings[r + 1];
    if (!lower) return;
    upper.forEach((corner, i) => {
      const n = (i + 1) % sides;
      model.face(lower[i]!, lower[n]!, upper[n]!, corner);
    });
  });
  return model;
}

/** A stone that lies in the river: flat on top, and wider under the water. One metre in radius. */
function fordStone(level: number): Model {
  const model = createModel().paint([0.45, level, 0.35, 0]);
  const sides = 11;
  const rng = createRng('inner-journey/ford');
  const uneven = Array.from({ length: sides }, () => 0.92 + 0.16 * rng.next());
  const rings = [
    [0.94, 0],
    [1.1, -0.05],
    [1.36, -0.2],
    [1.6, -0.5],
  ].map(([radius = 0, y = 0]) =>
    uneven.map((part, i): Triple => {
      const angle = (i / sides) * Math.PI * 2;
      return [Math.sin(angle) * radius * part, y, Math.cos(angle) * radius * part];
    }),
  );
  model.face(...rings[0]!);
  rings.forEach((upper, r) => {
    const lower = rings[r + 1];
    upper.forEach((corner, i) => {
      const n = (i + 1) % sides;
      if (lower) model.face(lower[i]!, lower[n]!, upper[n]!, corner);
    });
  });
  return model;
}

/** Old stairs with a low wall on each side, all the way down to the ground. */
function stairs(built: Built, ground: (x: number, z: number) => number): Model {
  const { line, top, way, height } = built;
  const model = createModel();
  const rng = createRng(`inner-journey/${built.id}/stairs`);
  const rise = height(top) - height(0);
  const count = Math.round(rise / 0.2);
  const tread = top / count;
  const turnAt = (along: number) => {
    const { dx, dz } = line.at(along);
    return Math.atan2(-dx, -dz);
  };
  for (let i = 0; i < count; i += 1) {
    const along = (i + 0.5) * tread;
    const { x, z } = line.at(along);
    const y = height(along);
    const down = 0.75;
    model
      .paint(rng.next() < 0.3 ? WORN : CUT)
      .at([x + 0.03 * (rng.next() - 0.5), y - down, z], turnAt(along) + 0.02 * (rng.next() - 0.5))
      .block([2 * way.half + 0.55, down, tread + 0.05], 0.035, 0.025);
  }
  // The walls: large stones on top of each other, a step higher every metre or so.
  const long = 1.16;
  const parts = Math.round((top + 0.3) / long);
  for (const side of [-1, 1]) {
    for (let i = 0; i < parts; i += 1) {
      const along = (i + 0.5) * ((top + 0.3) / parts);
      const { x, z, dx, dz } = line.at(along);
      const out = side * (way.half + 0.44);
      const [px, pz] = [x - dz * out, z + dx * out];
      const upTo = height(Math.min(top, along + long / 2)) + 0.3 + 0.05 * rng.next();
      const foot = Math.min(ground(px, pz), upTo - 0.6) - 0.35;
      let y = upTo;
      while (y > foot) {
        const high = 0.62 + 0.24 * rng.next();
        y -= high;
        model
          .paint(y + high === upTo ? WORN : CUT)
          .at([px + 0.05 * (rng.next() - 0.5), y, pz], turnAt(along) + 0.03 * (rng.next() - 0.5))
          .block([0.42, high, (top + 0.3) / parts - 0.015], 0.05, 0.045);
      }
    }
  }
  return model;
}

/** The arch: two pillars and a round of cut stones. Its middle is where the light arrives. */
const RADIUS = ARCH_FEET.aside;
const PILLAR = 2;
/** The keystone's light, above the ground of the arch. */
export const KEYSTONE = PILLAR + RADIUS + 0.06;

function arch(): Model {
  const model = createModel();
  const rng = createRng('inner-journey/arch');
  for (const side of [-1, 1]) {
    let y = -0.4;
    for (const [w, h, d] of [
      [1.02, 0.62, 1.02],
      [0.84, 0.62, 0.84],
      [0.8, 0.6, 0.8],
      [0.82, 0.58, 0.82],
    ] as const) {
      model
        .paint(y < 0 ? WORN : CUT)
        .at([side * RADIUS, y, 0], 0.05 * (rng.next() - 0.5))
        .block([w, h, d], 0.05, 0.04);
      y += h - 0.005;
    }
  }
  const stones = 9;
  const thick = 0.66;
  const each = Math.PI / stones;
  for (let i = 0; i < stones; i += 1) {
    const angle = (i + 0.5) * each - Math.PI / 2;
    const middle = i === (stones - 1) / 2;
    const deep = middle ? 0.92 : 0.76;
    const long = 2 * (RADIUS + 0.12) * Math.sin(each / 2) + 0.06;
    const inner = RADIUS - thick / 2;
    model
      .paint(rng.next() < 0.5 ? WORN : CUT)
      .at([Math.sin(angle) * inner, PILLAR + Math.cos(angle) * inner, 0], 0, 0, -angle)
      .block([long, middle ? thick + 0.18 : thick, deep], 0.055, 0.035);
  }
  return model;
}

/** Thin lines cut into both faces of the arch, which light runs through. */
function runes(): BufferGeometry {
  const position: number[] = [];
  /** How far along the line a corner is, from the keystone (0) to the foot (1), and across it. */
  const run: number[] = [];
  const index: number[] = [];
  const steps = 30;
  for (const face of [-1, 1]) {
    for (const side of [-1, 1]) {
      const first = position.length / 3;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const round = 0.62;
        const angle = Math.min(1, t / round) * (Math.PI / 2);
        const down = Math.max(0, (t - round) / (1 - round)) * (PILLAR - 0.25);
        const wave = 0.02 * Math.sin(t * 34);
        for (const across of [-1, 1]) {
          const radius = RADIUS + 0.02 + across * 0.05 + wave;
          position.push(
            side * Math.sin(angle) * radius,
            PILLAR + Math.cos(angle) * radius - down,
            face * (t > round ? 0.425 : 0.4),
          );
          run.push(t, across);
        }
        if (i === steps) continue;
        const n = first + 2 * i;
        index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('aRun', new BufferAttribute(new Float32Array(run), 2));
  geometry.setIndex(index);
  return geometry;
}

/** Half of the curtain in the arch: vines that hang from its round, with their leaves on cards. */
function vines(side: -1 | 1, tint: Color): BufferGeometry {
  const rng = createRng(`inner-journey/vines/${side}`);
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const card: number[] = [];
  const own: number[] = [];
  const index: number[] = [];
  const strands = 6;
  for (let s = 0; s < strands; s += 1) {
    const x = side * (0.08 + (s + 0.5 * rng.next()) * ((RADIUS - 0.34) / strands));
    const top = PILLAR + Math.sqrt(Math.max(0, (RADIUS - 0.2) ** 2 - x * x));
    const end = 0.12 + 0.35 * rng.next();
    const count = Math.ceil((top - end) / 0.2);
    for (let i = 0; i < count; i += 1) {
      const y = top - ((i + 0.5) / count) * (top - end);
      const size = 0.24 + 0.09 * rng.next();
      const turn = (rng.next() - 0.5) * 1.5;
      const roll = rng.next() * Math.PI * 2;
      const forward = (i % 2 ? 1 : -1) * (0.05 + 0.13 * rng.next());
      const pale = rng.next();
      const first = position.length / 3;
      // The rounder leaves of the picture (scripts/assets.mjs).
      const [left, up] = [0.5, 0];
      for (const [cx, cy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        const [px, py] = [
          (cx * Math.cos(roll) - cy * Math.sin(roll)) * size,
          (cx * Math.sin(roll) + cy * Math.cos(roll)) * size,
        ];
        position.push(x + px * Math.cos(turn), y + py, forward + px * Math.sin(turn));
        // As if the curtain were a cushion: its light is soft.
        const out = new Vector3(0.4 * px, 0.35 + 0.5 * py, Math.sign(forward)).normalize();
        normal.push(out.x, out.y, out.z);
        uv.push(left + 0.25 + cx * 0.24, up + 0.25 + cy * 0.24);
        card.push(0.72 + 0.28 * pale, pale, 0, 1);
        own.push(tint.r, tint.g, tint.b, 0.012);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  const geometry = new BufferGeometry();
  for (const [name, values, size] of [
    ['position', position, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
    ['aCard', card, 4],
    ['aOwn', own, 4],
  ] as const) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
  }
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

/** Planks over the water, on posts. */
function jetty(built: Built, ground: (x: number, z: number) => number): Model {
  const { line, way, height } = built;
  const model = createModel();
  const rng = createRng('inner-journey/jetty');
  const count = Math.round(line.length / 0.27);
  for (let i = 0; i < count; i += 1) {
    const along = (i + 0.5) * (line.length / count);
    const { x, z, dx, dz } = line.at(along);
    model
      .paint(PAINT.plank)
      .at([x, height(along) - 0.055, z], Math.atan2(-dx, -dz) + 0.05 * (rng.next() - 0.5))
      .block([2 * way.half + 0.24 + 0.12 * rng.next(), 0.055, 0.24], 0.012, 0.01);
  }
  for (const along of [1.1, 2.7, line.length - 0.12]) {
    const { x, z, dx, dz } = line.at(along);
    for (const side of [-1, 1]) {
      const out = side * (way.half + 0.13);
      const [px, pz] = [x - dz * out, z + dx * out];
      const foot = ground(px, pz) - 0.4;
      const high = height(along) + (along > 3 ? 0.5 : 0.12) - foot;
      model
        .paint(PAINT.post)
        .at([px, foot, pz], 0.3 * side, 0.03 * side)
        .block([0.13, high, 0.13], 0.03, 0.01);
    }
  }
  return model;
}

/** The planks of the bridge: each knows its turn, and its own middle to grow from. */
function planks({ line, way, height }: Built): Model {
  const model = createModel();
  const count = Math.round(line.length / 0.42);
  for (let i = 0; i < count; i += 1) {
    const along = (i + 0.5) * (line.length / count);
    const { x, z, dx, dz } = line.at(along);
    const y = height(along) - 0.07;
    model
      .paint([i / count, x, y, z])
      .at([x, y, z], Math.atan2(-dx, -dz))
      .block([2 * way.half + 0.1, 0.07, line.length / count - 0.07], 0.02, 0);
  }
  return model;
}

const LIGHT_PLANKS = {
  vertex: /* glsl */ `
attribute vec4 aOwn;
uniform float uGrown;
uniform vec4 uAcross;
varying vec3 vWorld;
varying vec3 vNormalAt;
varying float vHere;
varying float vAcross;
void main() {
  // One after another, each out of its own middle.
  vHere = smoothstep(0.0, 0.16, uGrown * 1.16 - aOwn.x);
  vec3 world = aOwn.yzw + (position - aOwn.yzw) * vec3(vHere, 1.0, vHere);
  world.y += 0.02 * sin(uTime * 1.1 + aOwn.x * 9.0);
  vWorld = world;
  vNormalAt = normal;
  vAcross = dot(position.xz - aOwn.yw, uAcross.xy) / uAcross.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`,
  fragment: /* glsl */ `
uniform vec3 uGold;
uniform vec3 uEdge;
varying vec3 vWorld;
varying vec3 vNormalAt;
varying float vHere;
varying float vAcross;
void main() {
  if (vHere < 0.01) discard;
  vec3 toEye = normalize(cameraPosition - vWorld);
  float rim = 1.0 - abs(dot(normalize(vNormalAt), toEye));
  float drift = texture2D(uNoise, vWorld.xz * 0.16 + uTime * vec2(0.013, 0.02)).r;
  // Lavender light, and gold where a plank ends: against the gold of the afternoon, it's the one
  // cool thing.
  float edge = smoothstep(0.62, 1.0, abs(vAcross));
  vec3 colour = mix(uEdge * vec3(0.82, 0.74, 1.12), uGold * 1.25, edge) * (0.86 + 0.42 * drift);
  // Brighter just after it has come.
  colour *= 1.0 + 0.9 * (1.0 - vHere);
  float cover = (0.5 + 0.3 * rim + 0.2 * edge) * vHere;
  gl_FragColor = finished(inMist(colour, vWorld), 1.0) * cover;
  gl_FragColor.a = cover;
}
`,
};

const RUNES = {
  vertex: /* glsl */ `
attribute vec2 aRun;
varying vec2 vRun;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vRun = aRun;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,
  fragment: /* glsl */ `
uniform vec3 uGold;
uniform vec3 uEdge;
uniform float uLit;
varying vec2 vRun;
varying vec3 vWorld;
void main() {
  if (inTheWay(vWorld) < grain(gl_FragCoord.xy)) discard;
  // The light runs down from the keystone, on both sides at once.
  float here = smoothstep(0.0, 0.12, uLit * 1.12 - vRun.x);
  float line = smoothstep(1.0, 0.35, abs(vRun.y));
  float flow = 0.8 + 0.2 * sin(vRun.x * 26.0 - uTime * 2.2);
  vec3 colour = mix(uEdge, uGold, 0.45) * flow * 1.25;
  // Unlit, it's a groove.
  vec4 groove = vec4(0.0, 0.0, 0.0, 0.42 * line);
  vec4 light = vec4(finished(inMist(colour, vWorld), 1.0).rgb * line, 0.9 * line);
  gl_FragColor = mix(groove, light, here);
}
`,
};

/** Mist on the stairs: too thick to see where they go. */
function shroud({ line, top, height }: Built): Puff[] {
  const rng = createRng('inner-journey/mist');
  return Array.from({ length: 22 }, (_, i): Puff => {
    const t = 0.16 + 0.98 * (i / 21);
    const along = t * top;
    const { x, z, dx, dz } = line.at(Math.min(line.length, along));
    const aside = (rng.next() - 0.5) * 3.4;
    return {
      x: x - dz * aside,
      y: height(Math.min(top, along)) + 0.35 + 1.6 * rng.next(),
      z: z + dx * aside,
      size: 1.7 + 1.5 * rng.next(),
      flat: 0.72,
      thick: 0.62,
      clear: 3.4,
    };
  });
}

export function createWays(air: Air, valley: Valley, plants: Plants, crafts: Crafts): Ways {
  const group = new Group();
  group.name = 'ways';
  const { ways, terrains } = valley;
  const own: (Mesh | { readonly geometry: BufferGeometry })[] = [];
  const materials: ShaderMaterial[] = [];

  // The stepping stones.
  const { line, top, height: high } = ways.stones;
  const count = stoneCount(top);
  const stones = plants.carved(steppingStone(), 'stepping stones', count);
  stones.frustumCulled = false;
  const matrix = new Matrix4();
  /** Out of the water one after another, and each settles a little past its place. */
  const rise = (part: number) => {
    for (let i = 0; i < count; i += 1) {
      const along = ((i + 0.5) * top) / count;
      const { x, z } = line.at(along);
      const t = Math.min(1, Math.max(0, part * 1.7 - (i / count) * 0.7));
      const up = 1 - (1 - t) ** 3 * Math.cos(t * 4.4);
      const y = -1.5 + (high(along) + 1.5) * up;
      matrix.makeRotationY(i * 2.1).setPosition(x, y, z);
      stones.setMatrixAt(i, matrix);
    }
    stones.instanceMatrix.needsUpdate = true;
  };
  group.add(stones);

  // The stones across the ford. They're so low that nobody would miss their shadow.
  const ford = plants.carved(fordStone(valley.ford - FORD_DRY), 'ford', FORD.length);
  ford.castShadow = false;
  FORD.forEach(({ x, z, radius }, i) => {
    matrix.makeRotationY(i * 1.7).scale(new Vector3(radius, 1, radius));
    ford.setMatrixAt(i, matrix.setPosition(x, valley.ford, z));
  });
  ford.computeBoundingSphere();
  group.add(ford);

  // The two flights of stairs, the mist on one, and the arch before the other.
  for (const [built, below] of [
    [ways.mist, terrains.path],
    [ways.arch, terrains.river],
  ] as const) {
    group.add(
      plants.carved(
        stairs(built, (x, z) => below.height(x, z)),
        `stairs ${built.id}`,
      ),
    );
  }
  const mist = createClouds(air, shroud(ways.mist));
  mist.mesh.renderOrder = 4;
  group.add(mist.mesh);

  const gate = new Group();
  gate.position.set(ARCH.x, terrains.river.height(ARCH.x, ARCH.z), ARCH.z);
  gate.add(plants.carved(arch(), 'arch', 1, true));
  const lines = shining(
    air,
    'runes',
    RUNES,
    {
      uGold: { value: SHINE.gold },
      uEdge: { value: SHINE.lavender },
      uLit: { value: 0 },
    },
    // Its two halves go round in opposite ways, so they're drawn from both sides.
    { side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
  );
  materials.push(lines);
  const carved = new Mesh(runes(), lines);
  carved.name = 'runes';
  own.push(carved);
  gate.add(carved);
  const leaf = ink('moss', 'teal', 0.28);
  const curtain = ([-1, 1] as const).map((side) => {
    const mesh = plants.leafy(vines(side, leaf), 'vines');
    gate.add(mesh);
    return { mesh, side };
  });
  group.add(gate);

  // The bridge of light.
  const { line: over, way: span, height: above } = ways.bridge;
  const { dx: along, dz: ahead } = over.at(over.length / 2);
  const planked = shining(air, 'bridge', LIGHT_PLANKS, {
    uGold: { value: SHINE.gold },
    uEdge: { value: SHINE.lavender },
    uGrown: { value: 0 },
    /** Which way is across it, and how wide it is that way. */
    uAcross: { value: new Vector4(-ahead, along, span.half + 0.05, 0) },
  });
  materials.push(planked);
  const bridge = new Mesh(planks(ways.bridge).build('aOwn'), planked);
  bridge.name = 'bridge';
  bridge.renderOrder = 2;
  own.push(bridge);
  group.add(bridge);

  group.add(
    crafts.mesh(
      jetty(ways.jetty, (x, z) => terrains.river.height(x, z)),
      'jetty',
    ),
  );

  /** How far each one is open: 0 is closed, 1 is open. */
  const now = Object.fromEntries(GATE_IDS.map((id) => [id, 0])) as Record<GateId, number>;
  let open: readonly GateId[] = [];
  let hurried = false;
  /** How much of the mist is still there, and how much there should be. */
  let thick = 1;
  let wanted = 1;
  const show = () => {
    stones.visible = now.stones > 0;
    if (stones.visible) rise(now.stones);
    planked.uniforms['uGrown']!.value = now.bridge;
    bridge.visible = now.bridge > 0;
    lines.uniforms['uLit']!.value = smoothstep(0, 0.6, now.arch);
    // Then the curtain draws back to both sides.
    const drawn = smoothstep(0.4, 1, now.arch);
    for (const { mesh, side } of curtain) {
      mesh.scale.x = 1 - 0.8 * drawn;
      mesh.position.x = side * (RADIUS - 0.4) * 0.8 * drawn;
    }
  };
  const middle = new Vector3();
  show();

  return {
    group,
    set(next, lifted, atOnce) {
      open = next;
      hurried = false;
      wanted = open.includes('mist') ? 0 : 1 - 0.5 * lifted;
      if (!atOnce) return;
      for (const id of GATE_IDS) now[id] = open.includes(id) ? 1 : 0;
      thick = wanted;
      mist.setAmount(thick);
      show();
    },
    hurry() {
      hurried = true;
    },
    update(delta, glows) {
      let changed = false;
      for (const id of GATE_IDS) {
        const goal = open.includes(id) ? 1 : 0;
        if (now[id] === goal) continue;
        const step = (delta / OPENING[id]) * (hurried ? 5 : 1);
        now[id] = goal > now[id] ? Math.min(goal, now[id] + step) : goal;
        changed = true;
      }
      if (changed) show();
      if (Math.abs(thick - wanted) > 0.002) {
        thick += (wanted - thick) * closes(hurried ? 0.15 : 0.8, delta);
        mist.setAmount(thick);
      }
      // The bridge gives off a little light of its own.
      for (let i = 0; i < 7 && now.bridge > 0; i += 1) {
        const at = ((i + 0.5) / 7) * over.length;
        const { x, z } = over.at(at);
        const come = smoothstep(i / 7, (i + 1.5) / 7, now.bridge * 1.2);
        glows.put(middle.set(x, above(at) - 0.05, z), 1.5, SHINE.lavender, 0.3 * come);
      }
      // A light in the keystone, once the crystals' light has come to it.
      if (now.arch > 0) {
        middle.copy(gate.position).y += KEYSTONE;
        for (const side of [-1, 1]) {
          middle.z = gate.position.z + side * 0.5;
          glows.put(middle, 0.5, SHINE.lavender, 0.8 * smoothstep(0, 0.2, now.arch));
        }
      }
    },
    look: (camera) => mist.update(camera),
    dispose() {
      for (const { geometry } of own) geometry.dispose();
      for (const material of materials) material.dispose();
      mist.dispose();
    },
  };
}
