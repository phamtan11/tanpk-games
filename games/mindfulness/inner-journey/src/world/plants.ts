/**
 * Trees, bushes, ferns and stones. The shapes come from the kit (scripts/assets.mjs); the colours,
 * the light and the wind are this world's own (materials.ts). Each kind is drawn in one go,
 * however many there are, and what's far away with far fewer corners.
 */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Frustum,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
  type Camera,
  type ShaderMaterial,
  type Sphere,
} from 'three';
import type { TreeKind } from '../content/river.ts';
import { MILLIMETRE, type Nature } from './assets.ts';
import { ROCK, rockUniforms } from './ground.ts';
import { SUN, createShadow, createSurface, type Air, type SurfaceOptions } from './materials.ts';
import type { Model } from './model.ts';
import { ink } from './palette.ts';
import type { Level } from './quality.ts';

/** One of a kind: where it stands, and what's its own. */
export interface Standing {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  readonly turn: number;
  /** Laid over, in radians: a log, a stone that leans. */
  readonly lean?: number;
  /** Its colour, for what has leaves. */
  readonly tint?: Color;
  /** Taller or flatter than it's made, as a part of its scale. */
  readonly tall?: number;
}

/** A plant sways as one, more the higher up. `aSway` is how far, in metres, at 1 m high. */
const SWAY = /* glsl */ `
  vec3 foot = toWorld[3].xyz;
  float high = max(world.y - foot.y, 0.0);
  world.xyz += windAt(vec3(foot.x, 0.0, foot.z), aOwn.w * high * high);
`;

const barkOptions = {
  name: 'bark',
  uniforms: {
    uBark: { value: ink('earth', 'mist', 0.16) },
    uBarkDark: { value: ink('earth', 'night', 0.62) },
    uMossOn: { value: ink('moss', 'teal', 0.25) },
  },
  vertexHead: /* glsl */ `
attribute vec4 aOwn;
varying float vHigh;
`,
  vertex: `${SWAY} vHigh = high;`,
  fragmentHead: /* glsl */ `
uniform vec3 uBark;
uniform vec3 uBarkDark;
uniform vec3 uMossOn;
varying float vHigh;
`,
  fragment: /* glsl */ `
  // Grooves that run up the trunk, and moss at its foot, on the side away from the sun.
  float around = atan(normalAt.x, normalAt.z);
  float grooves = texture2D(uNoise, vec2(around * 0.32 + vWorld.x * 0.12, vWorld.y * 0.1)).g;
  float patches = texture2D(uNoise, vWorld.xz * 0.23 + vWorld.y * 0.17).r;
  colour = mix(uBarkDark, uBark, smoothstep(0.25, 0.75, grooves * 0.7 + patches * 0.35));
  float mossy = smoothstep(2.2, 0.1, vHigh + 1.6 * patches) * smoothstep(0.5, -0.5, dot(normalAt, uSun));
  colour = mix(colour, uMossOn, 0.75 * max(mossy, smoothstep(0.55, 0.9, normalAt.y + 0.3 * patches) * 0.6));
  open = 0.55 + 0.45 * smoothstep(0.0, 1.0, vHigh);
`,
} satisfies SurfaceOptions;

/** Leaves on cards: crowns, bushes and ferns. */
const leafOptions = (leaves: Nature['leaves']) =>
  ({
    name: 'leaves',
    uniforms: {
      uLeaves: { value: leaves },
      uLeafShade: { value: ink('teal', 'night', 0.35) },
      uLeafLight: { value: ink('gold', 'mist', 0.2) },
    },
    parameters: { side: DoubleSide, alphaToCoverage: true },
    vertexHead: /* glsl */ `
attribute vec4 aOwn;
attribute vec4 aCard;
varying vec2 vLeaf;
varying vec3 vTint;
varying vec3 vCard;
`,
    vertex: /* glsl */ `
${SWAY}
  // Each card trembles on its own, more in a gust.
  float tremble = sin(uTime * 2.7 + aCard.g * 40.0 + foot.x) * min(high, 1.0) * min(aOwn.w * 9.0, 0.045);
  world.xyz += normalAt * tremble * (0.35 + gust(world.xz));
  vLeaf = uv;
  vTint = aOwn.rgb;
  vCard = vec3(aCard.r, aCard.g, high);
`,
    fragmentHead: /* glsl */ `
uniform sampler2D uLeaves;
uniform vec3 uLeafShade;
uniform vec3 uLeafLight;
varying vec2 vLeaf;
varying vec3 vTint;
varying vec3 vCard;

/** How much of this pixel the leaf covers. */
float covered() {
  float edge = texture2D(uLeaves, vLeaf).r;
  // From far away the distances blur together: the edge moves out, or the crown would go thin.
  vec2 texels = fwidth(vLeaf) * 512.0;
  float blur = clamp(log2(max(texels.x, texels.y)) * 0.26, 0.0, 1.0);
  return clamp((edge - mix(0.5, 0.25, blur)) / max(fwidth(edge), 0.02) + 0.5, 0.0, 1.0);
}
`,
    cut: /* glsl */ `
  float cover = covered();
  if (cover < 0.35) discard;
`,
    fragment: /* glsl */ `
  // A card right in front of the camera would fill the picture.
  alpha = cover * inTheWay(vWorld) * smoothstep(1.2, 3.4, distance(vWorld, cameraPosition));
  if (alpha < 0.06 + 0.3 * grain(gl_FragCoord.xy)) discard;
  float patches = texture2D(uNoise, vWorld.xz * 0.06 + vWorld.y * 0.05).r;
  // Deep inside the crown it's cool and dark. Outside, some clusters are paler than others.
  float outer = smoothstep(0.25, 0.95, vCard.x);
  // Blossom keeps its own colour there.
  float leafy = smoothstep(0.12, 0.0, vTint.b - vTint.g);
  colour = mix(mix(vTint * 0.5, uLeafShade, 0.4 * leafy), vTint, outer);
  colour = mix(colour, uLeafLight, (0.03 + 0.14 * vCard.y + 0.12 * smoothstep(0.45, 0.8, patches)) * outer);
  colour *= 0.88 + 0.24 * fract(vCard.y * 7.0);
  open = 0.45 + 0.55 * outer;
  // Leaves pass light on to the leaves behind them: a crown's own shade is never as deep as a wall's.
  sun = mix(sun, 1.0, outer * mix(0.62, 0.34, leafy));
  // The sun comes through on its own side, and around the outline. The rest of the crown is too thick.
  thin = outer * (0.1 + 0.62 * smoothstep(-0.35, 0.6, dot(normalAt, uSun)));
`,
  }) satisfies SurfaceOptions;

const stoneOptions = {
  name: 'stone',
  uniforms: rockUniforms,
  vertexHead: /* glsl */ `
attribute vec4 aOwn;
varying vec4 vStone;
`,
  // How far above its foot, how mossy, how high the water stands on it, and how broken it looks.
  vertex: 'vStone = vec4(world.y - toWorld[3].y, aOwn.x, world.y - aOwn.y, aOwn.z);',
  fragmentHead: /* glsl */ `
${ROCK}
varying vec4 vStone;
`,
  fragment: /* glsl */ `
  vec3 facet = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  normalAt = normalize(mix(normalAt, facet, vStone.w));
  float ragged = texture2D(uNoise, vWorld.xz * 0.31 + vWorld.y * 0.13).r - 0.5;
  colour = rockAt(vWorld, normalAt, ragged, vStone.y);
  // Wet up to a line above the water, and green just over it.
  float wet = smoothstep(0.16, 0.05, vStone.z + ragged * 0.12);
  colour *= mix(1.0, 0.52, wet);
  open = 0.6 + 0.4 * smoothstep(0.0, 0.5, vStone.x);
`,
} satisfies SurfaceOptions;

/** The same stone, overhead: it gives way where it would hide the Wanderer. */
const overheadOptions = {
  ...stoneOptions,
  name: 'stone overhead',
  fragment: /* glsl */ `
  ${stoneOptions.fragment}
  if (inTheWay(vWorld) < grain(gl_FragCoord.xy)) discard;
`,
} satisfies SurfaceOptions;

/** What a crown is made of: its colours, and how far it gives way to the wind. */
const CROWNS: Readonly<
  Record<TreeKind, { readonly tints: readonly Color[]; readonly sway: number }>
> = {
  elder: { tints: [ink('blossom', 'lavender', 0.2)], sway: 0.0028 },
  oak: { tints: [ink('moss', 'gold', 0.38), ink('moss', 'gold', 0.52)], sway: 0.0026 },
  round: { tints: [ink('moss', 'teal', 0.18), ink('moss', 'gold', 0.2)], sway: 0.0055 },
  tall: { tints: [ink('moss', 'river', 0.3), ink('moss', 'teal', 0.12)], sway: 0.0052 },
  young: { tints: [ink('moss', 'gold', 0.45), ink('moss', 'mist', 0.2)], sway: 0.0068 },
  pine: { tints: [ink('teal', 'moss', 0.42), ink('teal', 'moss', 0.6)], sway: 0.0036 },
  bare: { tints: [ink('earth')], sway: 0.002 },
};

const NOTHING = new Color(0, 0, 0);
const matrix = new Matrix4();
const place = new Vector3();
const size = new Vector3();
const quaternion = new Quaternion();
const euler = new Euler();

type Made = 'bark' | 'leaves' | 'stone';
/** What's one's own, beside its place: a colour and how far it sways, or what a stone needs. */
export type Own = readonly [Color, number] | readonly [number, number, number, number];

interface Many {
  readonly material: Made;
  readonly all: readonly Standing[];
  readonly own: (one: Standing) => Own;
  readonly shadow: boolean;
}

export interface Plants {
  /** Whatever is drawn simpler from far away, wherever it stands. */
  readonly group: Group;
  /** Many of one shape, all drawn whenever one of them can be seen. */
  add(options: Many & { readonly shape: string }): InstancedMesh | undefined;
  /**
   * Many of one shape, each drawn by its own distance: up to `reach` metres with every corner,
   * from there on with the `far` shape, if it has one.
   */
  scatter(
    options: Many & {
      readonly near?: string;
      readonly far?: string;
      readonly reach: (level: Level) => number;
      /** Those that are ever seen from close by: all of them, unless this says otherwise. */
      readonly close?: (one: Standing) => boolean;
    },
  ): void;
  trees(all: readonly (Standing & { readonly kind: TreeKind })[]): void;
  /**
   * Something cut out of the same stone as the boulders, once or many times. The camera keeps out
   * of stones; what it can't keep out of, because one walks under it, is `overhead`.
   */
  carved(model: Model, name: string, count?: number, overhead?: boolean): InstancedMesh;
  /** Something with the same leaves as the trees. */
  leafy(geometry: BufferGeometry, name: string): Mesh;
  setLevel(level: Level): void;
  /** Every frame. */
  update(camera: Camera): void;
  dispose(): void;
}

/** One that comes closer than this much past its limit changes back: nothing flickers. */
const HOLD = 1.5;
/** From how many metres away something may throw a shadow into the picture from outside it. */
const SHADED = 34;
/** How long the shadows of the tallest trees are, along the light. */
const SHADOW = 30;

/** Those of a crowd that are drawn now, by their numbers, in one of its two shapes. */
interface Shown {
  readonly mesh: InstancedMesh;
  readonly own: InstancedBufferAttribute;
  list: number[];
  next: number[];
}

interface Crowd {
  /** Sixteen numbers of a matrix for each one, four of its own, and the ball around it. */
  readonly matrices: Float32Array;
  readonly owned: Float32Array;
  readonly balls: readonly Sphere[];
  readonly isNear: Uint8Array;
  readonly near: Shown | undefined;
  readonly far: Shown | undefined;
  readonly reach: (level: Level) => number;
  /** 1 for those that somebody can come close to. */
  readonly close: Uint8Array;
  /** The ball around all of them. */
  readonly about: Sphere;
}

export function createPlants(air: Air, nature: Nature, first: Level): Plants {
  const leaves = leafOptions(nature.leaves);
  const materials = {
    bark: createSurface(air, barkOptions),
    leaves: createSurface(air, leaves),
    stone: createSurface(air, stoneOptions),
    overhead: createSurface(air, overheadOptions),
  };
  const shadows: Record<Made, ShaderMaterial> = {
    bark: createShadow(air, barkOptions),
    leaves: createShadow(air, leaves),
    stone: createShadow(air, stoneOptions),
  };
  const meshes: Mesh[] = [];
  const crowds: Crowd[] = [];
  const group = new Group();
  group.name = 'plants';
  let level = first;

  /** The numbers of every one of them, in one row. */
  const measure = (all: readonly Standing[], own: (one: Standing) => Own) => {
    const matrices = new Float32Array(all.length * 16);
    const owned = new Float32Array(all.length * 4);
    all.forEach((one, i) => {
      const { x, y, z, scale, turn, lean = 0, tall = 1 } = one;
      euler.set(lean, turn, 0, 'YXZ');
      const metres = scale * MILLIMETRE;
      matrix
        .compose(
          place.set(x, y, z),
          quaternion.setFromEuler(euler),
          size.set(metres, metres * tall, metres),
        )
        .toArray(matrices, i * 16);
      const values = own(one);
      if (values.length === 2) owned.set([values[0].r, values[0].g, values[0].b, values[1]], i * 4);
      else owned.set(values, i * 4);
    });
    return { matrices, owned };
  };

  const dressed = <T extends Mesh>(mesh: T, name: string, material: Made): T => {
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.customDepthMaterial = shadows[material];
    meshes.push(mesh);
    return mesh;
  };
  const build = (shape: string, material: Made, count: number, shadow: boolean) => {
    // The same corners, with this crowd's own numbers beside them.
    const geometry = new BufferGeometry().copy(nature.shape(shape));
    const card = geometry.getAttribute('color');
    if (card) {
      geometry.setAttribute('aCard', card);
      geometry.deleteAttribute('color');
    }
    const own = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    geometry.setAttribute('aOwn', own);
    const mesh = dressed(new InstancedMesh(geometry, materials[material], count), shape, material);
    mesh.castShadow = shadow;
    return { mesh, own };
  };

  const scatter: Plants['scatter'] = ({
    near,
    far,
    reach,
    material,
    all,
    own,
    shadow,
    close = () => true,
  }) => {
    if (all.length === 0) return;
    const show = (shape: string | undefined, throws: boolean): Shown | undefined => {
      if (!shape) return undefined;
      const { mesh, own: attribute } = build(shape, material, all.length, throws);
      // Each one is looked for in the picture by itself.
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.visible = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      attribute.setUsage(DynamicDrawUsage);
      group.add(mesh);
      return { mesh, own: attribute, list: [], next: [] };
    };
    const numbers = measure(all, own);
    const geometry = nature.shape((near ?? far)!);
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const balls = all.map((_, i) =>
      (geometry.boundingSphere as Sphere)
        .clone()
        .applyMatrix4(matrix.fromArray(numbers.matrices, i * 16)),
    );
    crowds.push({
      ...numbers,
      balls,
      about: balls.reduce((sum, ball) => sum.union(ball), balls[0]!.clone()),
      isNear: new Uint8Array(all.length),
      close: Uint8Array.from(all, (one) => Number(close(one))),
      near: show(near, shadow),
      far: show(far, false),
      reach,
    });
  };

  /** Copies those that are drawn now next to each other, if they aren't the same as before. */
  const settle = ({ matrices, owned }: Crowd, shown: Shown | undefined) => {
    if (!shown) return;
    const { mesh, own, list, next } = shown;
    const same = next.length === list.length && next.every((one, i) => one === list[i]);
    [shown.list, shown.next] = [next, list];
    list.length = 0;
    if (same) return;
    next.forEach((one, i) => {
      mesh.instanceMatrix.array.set(matrices.subarray(one * 16, one * 16 + 16), i * 16);
      own.array.set(owned.subarray(one * 4, one * 4 + 4), i * 4);
    });
    mesh.count = next.length;
    // With none of them to draw, it isn't even looked at.
    mesh.visible = next.length > 0;
    for (const attribute of [mesh.instanceMatrix, own]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, next.length * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  };
  const frustum = new Frustum();
  const shadow = { center: new Vector3(), radius: 0 } as Sphere;
  /** Whether the shadow of something, from it down to the ground, comes into the picture. */
  const shades = ({ center, radius }: Sphere): boolean => {
    shadow.radius = radius;
    for (let along = 0; along <= SHADOW; along += radius) {
      shadow.center.copy(center).addScaledVector(SUN, -along);
      if (frustum.intersectsSphere(shadow)) return true;
    }
    return false;
  };

  return {
    group,
    scatter,
    add({ shape, material, all, own, shadow }) {
      if (all.length === 0) return undefined;
      const { mesh, own: attribute } = build(shape, material, all.length, shadow);
      const { matrices, owned } = measure(all, own);
      mesh.instanceMatrix.array.set(matrices);
      attribute.array.set(owned);
      mesh.computeBoundingSphere();
      return mesh;
    },
    trees(all) {
      for (const [kind, { tints, sway }] of Object.entries(CROWNS)) {
        const those = all.filter((tree) => tree.kind === kind);
        // A larger tree is stiffer for its size, and moves as far at its top.
        const give = ({ scale }: Standing) => sway / scale;
        const reach = ({ trees }: Level) => trees;
        scatter({
          near: `${kind}-trunk`,
          far: `${kind}-trunk-far`,
          reach,
          material: 'bark',
          all: those,
          own: (tree) => [NOTHING, give(tree)],
          shadow: true,
        });
        if (kind === 'bare') continue;
        scatter({
          near: `${kind}-leaves`,
          far: `${kind}-leaves-far`,
          reach,
          material: 'leaves',
          all: those,
          own: (tree) => [
            tree.tint ?? (tints[Math.floor(tree.turn * 53) % tints.length] as Color),
            give(tree),
          ],
          shadow: true,
        });
      }
    },
    carved(model, name, count = 1, overhead = false) {
      const material = overhead ? materials.overhead : materials.stone;
      const mesh = new InstancedMesh(model.build('aOwn'), material, count);
      mesh.setMatrixAt(0, matrix.identity());
      return dressed(mesh, name, 'stone');
    },
    leafy: (geometry, name) => dressed(new Mesh(geometry, materials.leaves), name, 'leaves'),
    setLevel(next) {
      level = next;
    },
    update(camera) {
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      for (const crowd of crowds) {
        const { near, far, balls, isNear, close, about } = crowd;
        const reach = crowd.reach(level);
        const none = !far && camera.position.distanceTo(about.center) > about.radius + reach;
        balls.forEach((ball, i) => {
          if (none) return;
          const away = camera.position.distanceTo(ball.center);
          isNear[i] =
            near && close[i] && (!far || away < reach + (isNear[i] ? HOLD : -HOLD)) ? 1 : 0;
          if (isNear[i]) {
            if (!far && away > reach) return;
            const throws = near?.mesh.castShadow && away < SHADED;
            if (throws ? shades(ball) : frustum.intersectsSphere(ball)) near?.next.push(i);
          } else if (frustum.intersectsSphere(ball)) far?.next.push(i);
        });
        settle(crowd, near);
        settle(crowd, far);
      }
    },
    dispose() {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        if (mesh instanceof InstancedMesh) mesh.dispose();
      }
      for (const one of [...Object.values(materials), ...Object.values(shadows)]) one.dispose();
    },
  };
}
