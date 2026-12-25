/**
 * Grass, reeds and flowers: small things by the thousand, made in code. Every tuft grows out of
 * the colour of the ground under it, gives way to the wind in slow waves, and bends away from the
 * Wanderer. Where they grow is decided in logic/planting.ts.
 */
import {
  BufferAttribute,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Sphere,
  Vector3,
  type Camera,
  type ShaderMaterial,
} from 'three';
import { createRng } from '../logic/noise.ts';
import type { Plant } from '../logic/planting.ts';
import type { Slowly } from '../logic/slowly.ts';
import { MEADOW, meadowUniforms } from './ground.ts';
import { createSurface, type Air, type SurfaceOptions } from './materials.ts';
import { ink } from './palette.ts';

/** The corners of one tuft, as they're collected. */
interface Corners {
  /** Metres away from the stem, whatever its height. */
  readonly position: number[];
  readonly normal: number[];
  /** Where its stem stands in the tuft (x, z), how far up it is (0 to 1), and what it is. */
  readonly grow: number[];
  /** How far it leans here, as a part of its height. */
  readonly lean: number[];
  readonly index: number[];
}

/** What a corner belongs to. */
const BLADE = 0;
const PETAL = 1;
const HEART = 2;

const empty = (): Corners => ({ position: [], normal: [], grow: [], lean: [], index: [] });

/** A blade: two corners at the foot, two halfway up unless it's far away, and the tip. */
function addBlade(
  to: Corners,
  {
    x,
    z,
    turn,
    width,
    lean,
    high = 1,
  }: Record<'x' | 'z' | 'turn' | 'width' | 'lean', number> & { high?: number },
  far = false,
): void {
  const first = to.position.length / 3;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const corner = (side: number, t: number) => {
    const half = side * width * (t === 0 ? 0.5 : 0.42);
    to.position.push(cos * half, 0, -sin * half);
    // The blade faces the way it leans.
    to.normal.push(sin, 0, cos);
    to.grow.push(x, z, t * high, BLADE);
    const over = lean * (t * t + 0.25 * t);
    to.lean.push(sin * over * high, cos * over * high);
  };
  corner(-1, 0);
  corner(1, 0);
  if (far) {
    corner(0, 1);
    to.index.push(first, first + 1, first + 2);
    return;
  }
  corner(-1, 0.52);
  corner(1, 0.52);
  corner(0, 1);
  to.index.push(
    first,
    first + 1,
    first + 2,
    first + 1,
    first + 3,
    first + 2,
    first + 2,
    first + 3,
    first + 4,
  );
}

/** The blades of a tuft. */
const BLADES = 6;

/** Some blades that grow from about the same place, each leaning its own way. */
function createTuft(far: boolean): Corners {
  const rng = createRng('inner-journey/tuft');
  const to = empty();
  for (let i = 0; i < BLADES; i += 1) {
    const turn = (i / BLADES) * Math.PI * 2 + rng.next();
    const out = 0.04 + 0.17 * rng.next();
    const blade = {
      x: Math.sin(turn) * out,
      z: Math.cos(turn) * out,
      turn: turn + rng.next() - 0.5,
      width: 0.022 + 0.012 * rng.next(),
      lean: 0.2 + 0.42 * rng.next(),
      high: 0.6 + 0.4 * rng.next(),
    };
    addBlade(to, blade, far);
  }
  return to;
}

/** Three small flowers on thin stems: five petals around a heart. */
function createBunch(): Corners {
  const rng = createRng('inner-journey/bunch');
  const to = empty();
  for (let i = 0; i < 3; i += 1) {
    const turn = (i / 3) * Math.PI * 2 + rng.next();
    const [x, z] = [Math.sin(turn) * 0.11, Math.cos(turn) * 0.11];
    const lean = 0.16 + 0.2 * rng.next();
    const high = 0.72 + 0.28 * rng.next();
    addBlade(to, { x, z, turn, width: 0.012, lean, high });
    // The flower sits on the tip, turned a little to where the stem leans.
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const over = lean * 1.25 * high;
    const put = (px: number, py: number, pz: number, part: number) => {
      to.position.push(px, py, pz);
      to.normal.push(sin * 0.35, 1, cos * 0.35);
      to.grow.push(x, z, high, part);
      to.lean.push(sin * over, cos * over);
      return to.position.length / 3 - 1;
    };
    const size = 0.05 + 0.012 * rng.next();
    for (let p = 0; p < 5; p += 1) {
      const at = (p / 5) * Math.PI * 2 + turn;
      const petal = (angle: number, away: number, up: number) =>
        put(
          Math.sin(angle) * away,
          up - 0.4 * away * Math.cos(angle - turn),
          Math.cos(angle) * away,
          PETAL,
        );
      const heart = petal(at, 0.004, 0.002);
      const left = petal(at - 0.42, size * 0.66, 0.012);
      const right = petal(at + 0.42, size * 0.66, 0.012);
      const tip = petal(at, size, 0.008);
      to.index.push(heart, right, left, left, right, tip);
    }
    const middle = put(0, 0.018, 0, HEART);
    const around = [0, 1, 2, 3].map((n) => {
      const angle = (n / 4) * Math.PI * 2;
      return put(Math.sin(angle) * 0.014, 0.009, Math.cos(angle) * 0.014, HEART);
    });
    around.forEach((one, n) => to.index.push(middle, one, around[(n + 1) % 4] as number));
  }
  return to;
}

/** The side of a square of meadow that's drawn, or left out, as one. Far away, four are one. */
const TILE = 8;
/** From here on, a blade is a single triangle. */
const FAR = 7;
/** From the first to the second, the thicker meadow close to the camera ends. */
const LAWN = [4, 11] as const;
/** From here on, there's no grass to be seen, and no flower. */
const GONE = 50;
const WILTED = 30;

const options = {
  name: 'meadow',
  uniforms: {
    ...meadowUniforms,
    uTip: { value: ink('gold', 'mist', 0.35) },
    uReed: { value: ink('moss', 'river', 0.35) },
    uPetals: {
      value: [ink('mist', 'gold', 0.1), ink('lavender', 'mist', 0.22), ink('gold', 'mist', 0.12)],
    },
    /** How many of all the tufts are drawn, 0 to 1: the graphics level. */
    uShare: { value: 1 },
    /** How many more there are close to the camera. */
    uLawn: { value: 0 },
  },
  parameters: { side: DoubleSide },
  vertexHead: /* glsl */ `
attribute vec4 aGrow;
attribute vec2 aLean;
/** Where the tuft stands, and which way it's turned. */
attribute vec4 aPlace;
/** Its height, its turn to be left out (below 0 is a flower: never), and a number of its own. */
attribute vec3 aTuft;
uniform float uShare;
uniform float uLawn;
varying vec4 vGrow;
varying vec3 vTuft;
varying vec2 vRoot;
`,
  vertex: /* glsl */ `
  float away = distance(cameraPosition, aPlace.xyz);
  // Further away there are fewer tufts, and each is wider, so the meadow stays as full. Far away
  // they sink into the ground, which has their colour.
  float lawn = uLawn * (1.0 - smoothstep(${LAWN[0]}.0, ${LAWN[1]}.0, away));
  float share = (uShare + lawn) * mix(1.0, 0.2, smoothstep(6.0, 30.0, away));
  float height = aTuft.x * smoothstep(share, share * 0.85, aTuft.y) 
    * (aTuft.y < 0.0
      ? smoothstep(${WILTED}.0, ${WILTED - 12}.0, away)
      : smoothstep(${GONE}.0, ${GONE - 16}.0, away));
  float wide = min(inversesqrt(share), 3.6) * (1.0 + 0.05 * clamp(away - 5.0, 0.0, 24.0));
  vec2 turn = vec2(cos(aPlace.w), sin(aPlace.w));
  mat2 turned = mat2(turn.x, -turn.y, turn.y, turn.x);
  float up = aGrow.z;
  vec3 stem = vec3(turned * aGrow.xy * min(wide, 1.8), up * height);
  vec2 side = turned * position.xz * (aGrow.w < 0.5 ? wide : 1.0);
  vec2 over = turned * aLean * height;
  world = vec4(
    aPlace.x + stem.x + side.x + over.x,
    aPlace.y + stem.z + position.y - 0.02,
    aPlace.z + stem.y + side.y + over.y,
    1.0
  );
  vRoot = aPlace.xz + stem.xy;
  float push = gust(vRoot);
  world.xyz += windAt(vec3(vRoot.x, 0.0, vRoot.y), height * up * up * 0.62);

  // It bends away from someone walking through.
  vec2 aside = vRoot - uWalker.xz;
  float near = smoothstep(0.7, 0.12, length(aside)) * step(abs(uWalker.y - aPlace.y), 1.2) * up;
  world.xz += normalize(aside + 0.001) * near * 0.3 * min(height, 0.7);
  world.y -= near * 0.45 * height;

  vec2 facing = turned * normal.xz;
  normalAt = normalize(vec3(facing.x * 0.45, 1.0, facing.y * 0.45));
  vGrow = vec4(up, aGrow.w, push, aTuft.x);
  vTuft = aTuft;
`,
  fragmentHead: /* glsl */ `
${MEADOW}
uniform vec3 uTip;
uniform vec3 uReed;
uniform vec3 uPetals[3];
varying vec4 vGrow;
varying vec3 vTuft;
varying vec2 vRoot;
`,
  fragment: /* glsl */ `
  if (inTheWay(vWorld) < grain(gl_FragCoord.xy)) discard;
  float up = vGrow.x;
  colour = meadow(vRoot);
  // Reeds are taller than any grass, and have a colour of their own.
  colour = mix(colour, uReed, smoothstep(0.62, 0.8, vGrow.w));
  // The foot has the colour of the ground between the blades (ground.ts), so it never shows an end.
  colour *= mix(0.62, (0.9 + 0.32 * vTuft.z), smoothstep(0.02, 0.8, up));
  // The tips are pale, and paler where the wind lays them over.
  colour = mix(colour, uTip, up * up * (0.14 + 0.3 * vGrow.z));
  open = (0.8 + 0.2 * up) * underfoot(vWorld);
  sun *= simpleShade(vWorld);
  thin = 0.8 * up * up;
  if (vGrow.y > 0.5) {
    float kind = vTuft.z * 3.0;
    colour = kind < 1.3 ? uPetals[0] : kind < 2.4 ? uPetals[1] : uPetals[2];
    if (vGrow.y > 1.5) colour = kind < 2.4 ? uPetals[2] : uPetals[0];
    open = 1.0;
    thin = 0.6;
  }
`,
} satisfies SurfaceOptions;

export interface Meadow {
  readonly group: Group;
  /** Puts an island's grass, reeds and flowers there, some of them at a time. */
  plant(plants: MeadowPlants): Slowly<void>;
  /** How much of the grass is drawn, how much more close to the camera, and of the flowers: 1 is all. */
  setShare(share: number, lawn: number, flowers: number): void;
  /** Leaves out what's too far away to be seen. Every frame. */
  update(camera: Camera): void;
  dispose(): void;
}

/** The corners of a tuft, shared by all the squares. */
type Shape = Readonly<Record<'position' | 'normal' | 'aGrow' | 'aLean' | 'index', BufferAttribute>>;

const shapeOf = ({ position, normal, grow, lean, index }: Corners): Shape => ({
  position: new BufferAttribute(new Float32Array(position), 3),
  normal: new BufferAttribute(new Float32Array(normal), 3),
  aGrow: new BufferAttribute(new Float32Array(grow), 4),
  aLean: new BufferAttribute(new Float32Array(lean), 2),
  index: new BufferAttribute(new Uint16Array(index), 1),
});

function use(geometry: InstancedBufferGeometry, { index, ...corners }: Shape): void {
  for (const [name, attribute] of Object.entries(corners)) geometry.setAttribute(name, attribute);
  geometry.setIndex(index);
}

function crowd(
  shape: Shape,
  plants: readonly Plant[],
  /** Its turn to be left out. */
  turnOf: (plant: Plant) => number,
): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  use(geometry, shape);
  const places = new Float32Array(plants.length * 4);
  const tufts = new Float32Array(plants.length * 3);
  const middle = new Vector3();
  plants.forEach((plant, i) => {
    const { x, y, z, turn, scale, chance } = plant;
    places.set([x, y, z, turn], i * 4);
    tufts.set([scale, turnOf(plant), chance], i * 3);
    middle.x += x / plants.length;
    middle.y += y / plants.length;
    middle.z += z / plants.length;
  });
  geometry.setAttribute('aPlace', new InstancedBufferAttribute(places, 4));
  geometry.setAttribute('aTuft', new InstancedBufferAttribute(tufts, 3));
  geometry.instanceCount = plants.length;
  const radius = Math.max(
    ...plants.map(({ x, y, z }) => Math.hypot(x - middle.x, y - middle.y, z - middle.z)),
  );
  geometry.boundingSphere = new Sphere(middle, radius + 1.5);
  return geometry;
}

export interface MeadowPlants {
  readonly grass: readonly Plant[];
  readonly reeds: readonly Plant[];
  readonly flowers: readonly Plant[];
}

export function createMeadow(air: Air): Meadow {
  const material: ShaderMaterial = createSurface(air, options);
  const group = new Group();
  group.name = 'meadow';
  type Patch = Mesh<InstancedBufferGeometry>;
  interface Tile {
    readonly near: Patch;
    readonly far: Patch;
    readonly count: number;
  }
  /** Four tiles in a square, and all of them as one, for when they're far away. */
  const blocks: { readonly all: Patch; readonly count: number; readonly tiles: Tile[] }[] = [];
  const reeds: Patch[] = [];
  const flowers: { readonly mesh: Patch; readonly count: number }[] = [];
  let share = 1;
  let lawn = 0;
  let some = 1;

  const tuft = shapeOf(createTuft(false));
  const simple = shapeOf(createTuft(true));
  const bunch = shapeOf(createBunch());

  const add = (name: string, geometry: InstancedBufferGeometry): Patch => {
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    group.add(mesh);
    return mesh;
  };
  /** By the square they stand in, `size` metres wide. */
  const squares = (plants: readonly Plant[], size: number): Map<string, Plant[]> => {
    const all = new Map<string, Plant[]>();
    for (const plant of plants) {
      const key = `${Math.floor(plant.x / size)} ${Math.floor(plant.z / size)}`;
      const square = all.get(key);
      if (square) square.push(plant);
      else all.set(key, [plant]);
    }
    return all;
  };
  const awayFrom = (camera: Camera, { geometry }: Patch) => {
    const { center, radius } = geometry.boundingSphere as Sphere;
    return Math.max(0, camera.position.distanceTo(center) - radius);
  };

  return {
    group,
    *plant(plants) {
      for (const [key, block] of squares(plants.grass, 2 * TILE)) {
        const turns = new Map<Plant, number>();
        const turnOf = (plant: Plant) => turns.get(plant) ?? 0;
        const tiles: Tile[] = [];
        for (const [name, those] of squares(block, TILE)) {
          yield;
          those.forEach((plant, i) => turns.set(plant, i / those.length));
          const geometry = crowd(tuft, those, turnOf);
          // The same tufts, with simpler blades: only the corners are other ones.
          const other = geometry.clone();
          for (const same of ['aPlace', 'aTuft']) {
            other.setAttribute(same, geometry.getAttribute(same));
          }
          use(other, simple);
          const [near, far] = [add(`grass ${name}`, geometry), add(`grass ${name} far`, other)];
          tiles.push({ near, far, count: those.length });
        }
        yield;
        // In the order they're left out, so that it's the same tufts that stay.
        const sorted = [...block].sort((a, b) => turnOf(a) - turnOf(b));
        const all = add(`grass ${key} all`, crowd(simple, sorted, turnOf));
        blocks.push({ all, count: block.length, tiles });
      }
      yield;
      if (plants.reeds.length > 0)
        reeds.push(
          add(
            'reeds',
            crowd(tuft, plants.reeds, () => 0),
          ),
        );
      for (const [key, those] of squares(plants.flowers, 2 * TILE)) {
        yield;
        const mesh = add(
          `flowers ${key}`,
          crowd(bunch, those, () => -1),
        );
        flowers.push({ mesh, count: those.length });
      }
    },
    setShare(next, close, small) {
      share = next;
      lawn = close;
      some = small;
      material.uniforms['uShare']!.value = next;
      material.uniforms['uLawn']!.value = close;
    },
    update(camera) {
      /** Those that have some height so far away: the same curve as in the shader. */
      const thin = ({ geometry }: Patch, count: number, away: number) => {
        const smooth = (from: number, to: number) => {
          const t = Math.min(1, Math.max(0, (away - from) / (to - from)));
          return t * t * (3 - 2 * t);
        };
        const kept = (share + lawn * (1 - smooth(...LAWN))) * (1 - 0.8 * smooth(6, 30));
        geometry.instanceCount = Math.min(count, Math.ceil(count * kept) + 1);
      };
      for (const { all, count, tiles } of blocks) {
        const away = awayFrom(camera, all);
        all.visible = away >= FAR && away < GONE;
        if (all.visible) thin(all, count, away);
        for (const { near, far, count: some_ } of tiles) {
          near.visible = far.visible = false;
          if (away >= FAR) continue;
          const own = awayFrom(camera, near);
          const mesh = own < FAR ? near : far;
          mesh.visible = own < GONE;
          thin(mesh, some_, own);
        }
      }
      for (const mesh of reeds) mesh.visible = awayFrom(camera, mesh) < GONE;
      for (const { mesh, count } of flowers) {
        mesh.visible = awayFrom(camera, mesh) < WILTED;
        mesh.geometry.instanceCount = Math.ceil(count * some);
      }
    },
    dispose() {
      for (const mesh of group.children as Mesh[]) mesh.geometry.dispose();
      material.dispose();
    },
  };
}
