/**
 * The two puzzles as they look: the Silent Stones with their glowing signs, and Flowing Light
 * with its spring, its crystals and its beams. What a touch does is decided in logic/stones.ts
 * and logic/light.ts; this only shows how things stand.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
  Vector4,
  type ShaderMaterial,
} from 'three';
import {
  ARCH,
  CRYSTALS,
  MEMORY_POINT,
  SEAT,
  SPRING,
  STONES,
  type CrystalId,
  type Point,
  type StoneId,
} from '../content/river.ts';
import type { Shown } from '../logic/explore.ts';
import { CRYSTAL_IDS, REACH, flowing, type Flowing, type Turns } from '../logic/light.ts';
import { createRng } from '../logic/noise.ts';
import { DARK, ORDER, pulse, solved, speaking, type Stones } from '../logic/stones.ts';
import { closes } from '../logic/walk.ts';
import { SHINE, shining, type Glows } from './glows.ts';
import { createShadow, createSurface, type Air, type SurfaceOptions } from './materials.ts';
import { createModel, type Triple } from './model.ts';
import { ink } from './palette.ts';
import type { Plants } from './plants.ts';
import { KEYSTONE } from './ways.ts';

/** How near someone has to be for the stones to speak, in metres. */
const LISTENING = 15;
/** How long they're silent after a touch, in seconds. */
const HUSH = 2.6;
/** How high above the ground the light flows. */
export const FLOW = 1.42;

export interface Riddles {
  readonly group: Group;
  set(shown: Shown, atOnce: boolean): void;
  update(options: {
    readonly delta: number;
    readonly time: number;
    readonly glows: Glows;
    /** Where the player is. */
    readonly at: Point;
  }): void;
  /** Where the light of a stone or a crystal is, for the Guide to come to. */
  place(id: StoneId | CrystalId): Vector3;
  dispose(): void;
}

/** What happens in them that can be heard. */
export interface RiddleSounds {
  /** A stone speaks by itself. */
  speaks(id: StoneId): void;
}

/** The three signs, cut into the stones: drawn as distances to their lines. */
const SIGNS = {
  vertex: /* glsl */ `
attribute vec4 aSign;
uniform vec4 uBright;
varying vec2 vAt;
varying vec2 vSign;
varying vec3 vWorld;
void main() {
  vWorld = position;
  vAt = aSign.xy;
  vSign = vec2(aSign.z, aSign.z < 0.5 ? uBright.x : aSign.z < 1.5 ? uBright.y : uBright.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`,
  fragment: /* glsl */ `
uniform vec3 uGold;
uniform vec3 uEdge;
varying vec2 vAt;
varying vec2 vSign;
varying vec3 vWorld;

/** Rings that spread from a drop. */
float ripple(vec2 at) {
  float out_ = length(at - vec2(0.0, -0.1));
  return min(abs(out_ - 0.16), min(abs(out_ - 0.42), abs(out_ - 0.7)));
}

/** A leaf: two arcs, its middle, and a few veins. */
float leaf(vec2 at) {
  at = mat2(0.88, 0.47, -0.47, 0.88) * at;
  vec2 side = vec2(abs(at.x), at.y);
  float edge = abs(length(side + vec2(0.62, 0.0)) - 1.0);
  edge = max(edge, abs(at.y) - 0.79);
  float middle = max(abs(at.x), abs(at.y + 0.12) - 0.72);
  float slant = at.y - 0.75 * side.x;
  float veins = max(abs(fract(slant * 2.6 + 0.5) - 0.5) / 2.6 * 0.8, side.x + 0.75 * abs(at.y) - 0.42);
  return min(edge, min(middle, max(veins, abs(at.y) - 0.52)));
}

/** Three waves, one over the other. */
float wave(vec2 at) {
  float line = 10.0;
  for (int i = -1; i <= 1; i++) {
    float height = 0.44 * float(i) + 0.13 * sin(at.x * 5.6 + float(i) * 1.1);
    line = min(line, abs(at.y - height) * 0.82);
  }
  return max(line, abs(at.x) - 0.76);
}

void main() {
  float line = vSign.x < 0.5 ? ripple(vAt) : vSign.x < 1.5 ? leaf(vAt) : wave(vAt);
  float soft = fwidth(line) + 0.012;
  float cut = 1.0 - smoothstep(0.045 - soft, 0.045 + soft, line);
  float halo = exp(-max(line - 0.03, 0.0) * 9.0) * smoothstep(1.0, 0.7, length(vAt));
  float bright = vSign.y;
  // Even in the dark they can be read: old gold in the grooves.
  vec3 colour = mix(uEdge * 0.5, uGold, 0.25 + 0.75 * bright);
  vec3 seen = finished(inMist(colour * (0.34 + 1.1 * bright), vWorld), 1.0).rgb;
  float cover = cut * (0.62 + 0.38 * bright);
  gl_FragColor = vec4(seen * cover + uGold * halo * bright * 0.32, cover);
}
`,
};

/** A line of light through the air, as a ribbon that turns to the camera. */
const BEAMS = {
  vertex: /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aTo;
/** How far it has come, and whether it arrives. */
attribute vec2 aShow;
varying vec2 vAt;
varying vec2 vShow;
varying vec3 vWorld;
varying float vLong;
void main() {
  vec3 way = aTo - aFrom;
  vLong = length(way);
  vec3 world = aFrom + way * position.y;
  vec3 aside = normalize(cross(way, cameraPosition - world));
  world += aside * position.x * 0.24;
  vAt = position.xy;
  vShow = aShow;
  vWorld = world;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`,
  fragment: /* glsl */ `
uniform vec3 uGold;
uniform vec3 uEdge;
varying vec2 vAt;
varying vec2 vShow;
varying vec3 vWorld;
varying float vLong;
void main() {
  float along = vAt.y;
  float across = abs(vAt.x);
  float metres = along * vLong;
  float come = 1.0 - smoothstep(vShow.x * vLong - 0.5, vShow.x * vLong, metres);
  // Meeting nothing, it fades into the air.
  float reach = mix(sq(1.0 - along), 1.0, vShow.y);
  float flow = 0.75 + 0.45 * texture2D(uNoise, vec2(metres * 0.11 - uTime * 0.16, 0.37)).r;
  float core = smoothstep(0.26, 0.1, across);
  float halo = sq(1.0 - across) * 0.42;
  float light = come * reach * flow;
  vec3 colour = uGold * core * 0.95 + uEdge * halo * 0.6;
  float far = exp(-uMistShape.x * distance(vWorld, cameraPosition));
  gl_FragColor = vec4(colour * light, (0.7 * core + 0.3 * halo) * min(1.0, light)) * far;
}
`,
};

const crystalOptions = {
  name: 'crystal',
  uniforms: {
    uCrystal: { value: ink('lavender', 'mist', 0.35) },
    uHeart: { value: SHINE.gold },
  },
  vertexHead: /* glsl */ `
attribute float aLit;
varying float vLit;
varying vec3 vIn;
`,
  vertex: 'vLit = aLit; vIn = position;',
  fragmentHead: /* glsl */ `
uniform vec3 uCrystal;
uniform vec3 uHeart;
varying float vLit;
varying vec3 vIn;
`,
  fragment: /* glsl */ `
  float edge = sq(1.0 - max(dot(normalAt, toEye), 0.0));
  float bands = 0.5 + 0.5 * sin(vIn.z * 21.0 + vIn.x * 13.0);
  colour = uCrystal * (0.62 + 0.3 * bands);
  thin = 0.9;
  // The sky inside it, and once light flows through, a warm heart.
  glow = horizon(reflect(-toEye, normalAt)) * (0.12 + 0.4 * edge) * (1.0 - 0.5 * vLit);
  glow += uHeart * vLit * (0.1 + 0.26 * edge + 0.12 * bands);
`,
} satisfies SurfaceOptions;

/** A standing stone: how wide, high and thick, and how it leans. */
const SHAPES: Readonly<Record<StoneId, { readonly size: Triple; readonly lean: number }>> = {
  ripple: { size: [0.98, 2.05, 0.56], lean: 0.03 },
  leaf: { size: [0.86, 2.5, 0.54], lean: -0.03 },
  wave: { size: [1.08, 1.85, 0.6], lean: 0.05 },
};
/** Half the size of a sign. */
const SIGN = 0.33;

/** A tall stone, narrower at the top and broken there, with a flat face to the south. */
function menhir([w, h, d]: Triple, seed: string) {
  const rng = createRng(`inner-journey/${seed}`);
  const model = createModel();
  const rows = 5;
  const sides = 10;
  const rings = Array.from({ length: rows + 1 }, (_, r): Triple[] => {
    const t = r / rows;
    const y = r === 0 ? -0.5 : t * h;
    const narrow = 1 - 0.2 * t - 0.42 * Math.max(0, t - 0.82) * 5 * 0.45;
    return Array.from({ length: sides }, (__, i): Triple => {
      const angle = ((i + 0.5) / sides) * Math.PI * 2;
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      // Almost a box: its broad faces are flat enough to be written on.
      const round = (value: number) => Math.sign(value) * Math.abs(value) ** 0.45;
      const chip = r === 0 || r === rows ? 0.05 : 0.025;
      return [
        round(sin) * (w / 2) * narrow + chip * (rng.next() - 0.5),
        y + (r === rows ? 0.22 * (sin * 0.5 + rng.next() - 0.5) : 0),
        round(cos) * (d / 2) * narrow,
      ];
    });
  });
  rings.forEach((lower, r) => {
    model.paint([r > rows - 2 ? 0.8 : 0.3, -100, 0.2, 0]);
    const upper = rings[r + 1];
    if (!upper) model.face(...lower);
    else
      lower.forEach((corner, i) => {
        const n = (i + 1) % sides;
        model.face(corner, lower[n]!, upper[n]!, upper[i]!);
      });
  });
  return model;
}

/** Six sides, a long point ahead (north) and a short one behind. It hangs in the air, level. */
function crystalShape(): BufferGeometry {
  const model = createModel();
  const [ahead, middle, behind, wide] = [0.66, 0.05, 0.3, 0.17];
  const ring = Array.from({ length: 6 }, (_, i): Triple => {
    const angle = (i / 6) * Math.PI * 2;
    return [Math.sin(angle) * wide, Math.cos(angle) * wide * 1.12, middle];
  });
  ring.forEach((corner, i) => {
    const next = ring[(i + 1) % 6]!;
    model.face(corner, next, [0, 0, -ahead]);
    model.face(next, corner, [0, 0, behind]);
  });
  const geometry = model.build('aOwn');
  geometry.deleteAttribute('aOwn');
  return geometry;
}

/** The marks of the eight ways, on the plinth of a crystal, and the plinth itself. */
function plinth() {
  const model = createModel()
    .paint([0.4, -100, 0.1, 0])
    .at([0, -0.3, 0])
    .block([0.82, 0.48, 0.82], 0.06, 0.03)
    .at([0, 0.17, 0], Math.PI / 8)
    .turned(
      [
        [0, 0],
        [0.3, 0],
        [0.24, 0.12],
        [0.22, 0.5],
        [0.33, 0.62],
        [0.36, 0.7],
        [0.33, 0.76],
        [0, 0.76],
      ],
      8,
    );
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    model
      .at([Math.sin(angle) * 0.29, 0.92, Math.cos(angle) * 0.29], angle)
      .block([0.035, 0.035, 0.07], 0.008, 0);
  }
  return model;
}

/** A slab that broke off the rock long ago: no two sides alike, worn along its edge. */
function slab() {
  // How far its edge is from the middle, all the way round, in metres.
  const edge = [1.2, 1.02, 1.12, 0.84, 0.92, 1.3, 1.26, 1.04, 0.86, 0.95];
  const ring = (part: number, height: (i: number) => number): Triple[] =>
    edge.map((far, i) => {
      const angle = ((i + 0.24 * Math.sin(i * 5.3)) / edge.length) * Math.PI * 2;
      return [Math.sin(angle) * far * part, height(i), Math.cos(angle) * far * part];
    });
  const rings = [
    ring(1.03, () => -0.3),
    ring(1, (i) => 0.02 + 0.015 * Math.sin(i * 3.1)),
    ring(0.93, (i) => 0.075 + 0.015 * Math.sin(i * 2.3)),
    ring(0.4, (i) => 0.085 + 0.012 * Math.sin(i * 1.7)),
  ];
  const model = createModel().paint([0.68, -100, 0.55, 0]);
  rings.forEach((lower, r) => {
    const upper = rings[r + 1];
    lower.forEach((from, i) => {
      const to = lower[(i + 1) % lower.length]!;
      if (upper) model.face(from, to, upper[(i + 1) % upper.length]!, upper[i]!);
      else model.face(from, to, [0.05, 0.09, -0.04]);
    });
  });
  return model;
}

export function createRiddles(
  air: Air,
  ground: (x: number, z: number) => number,
  plants: Plants,
  sounds: RiddleSounds,
): Riddles {
  const group = new Group();
  group.name = 'riddles';
  const materials: ShaderMaterial[] = [];
  const geometries: BufferGeometry[] = [];
  const matrix = new Matrix4();
  const on = ({ x, z }: Point, up = 0) => new Vector3(x, ground(x, z) + up, z);

  // The Silent Stones, each turned a little towards whoever comes up the path.
  const corners: number[] = [];
  const signs: number[] = [];
  const index: number[] = [];
  const lights = {} as Record<StoneId | CrystalId, Vector3>;
  ORDER.forEach((id, n) => {
    const { size, lean } = SHAPES[id];
    const at = on(STONES[id]);
    const turn = 0.32 - 0.3 * n;
    const mesh = plants.carved(menhir(size, id), `stone ${id}`);
    mesh.position.copy(at);
    mesh.rotation.set(lean, turn, 0.6 * lean, 'YXZ');
    mesh.updateMatrixWorld();
    group.add(mesh);
    for (const face of [1, -1]) {
      const first = corners.length / 3;
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        const corner = new Vector3(
          x * SIGN * face,
          size[1] * 0.64 + y * SIGN,
          // The stone gets thinner towards its top, and the sign lies on it.
          face * ((size[2] / 2) * (1 - 0.2 * (0.64 + (y * SIGN) / size[1])) + 0.012),
        ).applyMatrix4(mesh.matrixWorld);
        corners.push(corner.x, corner.y, corner.z);
        signs.push(x, y, n, 0);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    lights[id] = new Vector3(0, size[1] * 0.64, size[2] / 2 + 0.1).applyMatrix4(mesh.matrixWorld);
  });
  const signed = new BufferGeometry();
  signed.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  signed.setAttribute('aSign', new BufferAttribute(new Float32Array(signs), 4));
  signed.setIndex(index);
  const bright = new Vector4();
  const cut = shining(
    air,
    'signs',
    SIGNS,
    {
      uBright: { value: bright },
      uGold: { value: SHINE.gold },
      uEdge: { value: SHINE.lavender },
    },
    { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
  );
  materials.push(cut);
  geometries.push(signed);
  const signMesh = new Mesh(signed, cut);
  signMesh.name = 'signs';
  group.add(signMesh);

  // Flowing Light: three plinths, three crystals, the spring, and the beams between them.
  const plinths = plants.carved(plinth(), 'plinths', CRYSTAL_IDS.length);
  const crystals = new InstancedMesh(
    crystalShape(),
    createSurface(air, crystalOptions),
    CRYSTAL_IDS.length,
  );
  crystals.name = 'crystals';
  crystals.castShadow = true;
  crystals.receiveShadow = true;
  crystals.frustumCulled = false;
  crystals.customDepthMaterial = createShadow(air, crystalOptions);
  materials.push(
    crystals.material as ShaderMaterial,
    crystals.customDepthMaterial as ShaderMaterial,
  );
  geometries.push(crystals.geometry);
  const litNow = new InstancedBufferAttribute(new Float32Array(3), 1).setUsage(DynamicDrawUsage);
  crystals.geometry.setAttribute('aLit', litNow);
  CRYSTAL_IDS.forEach((id, i) => {
    const at = on(CRYSTALS[id]);
    plinths.setMatrixAt(i, matrix.makeTranslation(at));
    lights[id] = at.setY(at.y + FLOW);
  });
  plinths.computeBoundingSphere();
  group.add(plinths, crystals);

  const spring = on(SPRING);
  const well = createModel();
  const rng = createRng('inner-journey/spring');
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * Math.PI * 2;
    well
      .paint([0.8, -100, 0.3, 0])
      .at([Math.sin(angle) * 0.56, -0.2, Math.cos(angle) * 0.56], angle + 0.1 * rng.next())
      .block([0.42, 0.5 + 0.12 * rng.next(), 0.26], 0.07, 0.05);
  }
  const basin = plants.carved(well, 'spring');
  basin.position.copy(spring);
  group.add(basin);
  const source = spring.clone().setY(spring.y + FLOW);

  const ribbon = new InstancedBufferGeometry();
  const [steps, most] = [8, CRYSTAL_IDS.length + 1];
  const strip: number[] = [];
  const strips: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    strip.push(-1, i / steps, 0, 1, i / steps, 0);
    if (i < steps) strips.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  }
  ribbon.setAttribute('position', new BufferAttribute(new Float32Array(strip), 3));
  ribbon.setIndex(strips);
  const [from, to, show] = [3, 3, 2].map((size) =>
    new InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(DynamicDrawUsage),
  ) as [InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute];
  ribbon.setAttribute('aFrom', from);
  ribbon.setAttribute('aTo', to);
  ribbon.setAttribute('aShow', show);
  ribbon.instanceCount = most;
  const beam = shining(air, 'beams', BEAMS, {
    uGold: { value: SHINE.gold },
    uEdge: { value: SHINE.lavender },
  });
  materials.push(beam);
  geometries.push(ribbon);
  const beams = new Mesh(ribbon, beam);
  beams.name = 'beams';
  beams.frustumCulled = false;
  beams.renderOrder = 3;
  group.add(beams);
  const keystone = on(ARCH, KEYSTONE);

  // Two flat stones to sit on: above the bend, and by the pool.
  const seats = plants.carved(slab(), 'seats', 2);
  [MEMORY_POINT, SEAT].forEach((place, i) => {
    seats.setMatrixAt(i, matrix.makeRotationY(0.4 + 2.3 * i).setPosition(on(place)));
  });
  seats.computeBoundingSphere();
  group.add(seats);

  // How things stand, and how far they've come to look like it.
  let stones: Stones = DARK;
  let turns: Turns | undefined;
  let flow: Flowing | undefined;
  /** Each stone's light, and how it's asked to be. */
  const shine: Record<StoneId, number> = { ripple: 0, leaf: 0, wave: 0 };
  /** Seconds until the stones speak again, and since they began. */
  let hush = 0;
  let said = 0;
  let speaker: StoneId | undefined;
  /** Each crystal's turn in radians, growing for ever, and where it's going. */
  const angle: Record<CrystalId, number> = { first: 0, second: 0, third: 0 };
  const goal: Record<CrystalId, number> = { first: 0, second: 0, third: 0 };
  const lit: Record<CrystalId, number> = { first: 0, second: 0, third: 0 };
  const come = new Float32Array(most);
  const quaternion = new Quaternion();
  const UP = new Vector3(0, 1, 0);
  const one = new Vector3(1, 1, 1);
  const [here, there] = [new Vector3(), new Vector3()];

  return {
    group,
    place: (id) => lights[id],
    set(shown, atOnce) {
      if (shown.stones !== stones) {
        hush = HUSH;
        said = 0;
        speaker = undefined;
      }
      stones = shown.stones;
      for (const id of CRYSTAL_IDS) {
        const eighth = shown.turns[id];
        const now = turns?.[id];
        // Clockwise, seen from above, and always onwards.
        goal[id] =
          now === undefined
            ? -eighth * (Math.PI / 4)
            : goal[id] - ((eighth - now + 8) % 8) * (Math.PI / 4);
        if (now === undefined || atOnce) angle[id] = goal[id];
      }
      turns = shown.turns;
      flow = flowing(turns);
      if (atOnce) {
        for (const id of ORDER) shine[id] = stones.lit.includes(id) ? 1 : 0;
        for (const id of CRYSTAL_IDS) lit[id] = flow.lit.includes(id) ? 1 : 0;
        come.fill(1);
      }
    },
    update({ delta, time, glows, at }) {
      if (!flow) return;
      // The stones say their order, over and over, to whoever is near enough to hear it.
      const middle = STONES.leaf;
      const near = Math.hypot(at.x - middle.x, at.z - middle.z) < LISTENING;
      let voice: ReturnType<typeof speaking>;
      if (!solved(stones) && near) {
        hush = Math.max(0, hush - delta);
        if (hush === 0) {
          voice = speaking(said);
          said += delta;
          if (voice && voice.id !== speaker) sounds.speaks(voice.id);
          speaker = voice?.id;
        }
      } else if (!near) [said, speaker, hush] = [0, undefined, 0.8];
      for (const id of ORDER) {
        const held = stones.lit.includes(id) ? 0.85 + 0.1 * Math.sin(time * 1.3) : 0;
        const wanted = Math.max(held, voice?.id === id ? pulse(voice.part) : 0);
        shine[id] += (wanted - shine[id]) * closes(wanted > shine[id] ? 0.05 : 0.14, delta);
        glows.put(lights[id], 1.15, SHINE.gold, 0.55 * shine[id]);
      }
      bright.set(shine.ripple, shine.leaf, shine.wave, 0);

      // The crystals turn, and the light goes with them.
      CRYSTAL_IDS.forEach((id, i) => {
        angle[id] += (goal[id] - angle[id]) * closes(0.075, delta);
        const wanted = flow!.lit.includes(id) ? 1 : 0;
        lit[id] += (wanted - lit[id]) * closes(0.12, delta);
        litNow.setX(i, lit[id]);
        here.copy(lights[id]).y += 0.025 * Math.sin(time * 0.9 + i * 2);
        quaternion.setFromAxisAngle(UP, angle[id]);
        crystals.setMatrixAt(i, matrix.compose(here, quaternion, one));
        glows.put(here, 1.3, SHINE.lavender, 0.12 + 0.2 * lit[id]);
      });
      litNow.needsUpdate = true;
      crystals.instanceMatrix.needsUpdate = true;

      const { beams: lines } = flow;
      for (let i = 0; i < most; i += 1) {
        const line = lines[i];
        const id = CRYSTAL_IDS[i - 1];
        // Each one waits for the light to have come to where it starts.
        const ready = line && (i === 0 || (come[i - 1]! > 0.9 && lit[id!] > 0.4));
        come[i] = ready ? Math.min(1, come[i]! + delta * 2.4) : 0;
        if (!line) {
          show.setXY(i, 0, 0);
          continue;
        }
        const start = id ? lights[id] : source;
        const next = CRYSTAL_IDS[i];
        const settled = !id || Math.abs(goal[id] - angle[id]) < 0.06;
        if (line.arrives && settled) there.copy(next ? lights[next] : keystone);
        else {
          const way = id ? angle[id] : 0;
          there.set(start.x - Math.sin(way) * REACH, start.y, start.z - Math.cos(way) * REACH);
        }
        from.setXYZ(i, start.x, start.y, start.z);
        to.setXYZ(i, there.x, there.y, there.z);
        show.setXY(i, come[i]!, line.arrives && settled ? 1 : 0);
      }
      for (const attribute of [from, to, show]) attribute.needsUpdate = true;

      // The spring: light that wells up and falls back.
      glows.put(source, 0.95, SHINE.gold, 0.75 + 0.1 * Math.sin(time * 1.9));
      for (let i = 0; i < 9; i += 1) {
        const age = (time * 0.42 + i / 9) % 1;
        const round = i * 2.4;
        here.set(
          source.x + Math.sin(round) * 0.3 * age,
          spring.y + 0.25 + 1.5 * Math.sin(Math.PI * Math.min(1, age * 0.85)) * 0.86,
          source.z + Math.cos(round) * 0.3 * age,
        );
        glows.put(here, 0.09, SHINE.gold, 1.1 * Math.sin(Math.PI * age));
      }
    },
    dispose() {
      for (const one_ of [...geometries, ...materials]) one_.dispose();
      crystals.dispose();
    },
  };
}
