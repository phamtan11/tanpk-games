/**
 * Trees, bushes, ferns and stones. The shapes come from the kit (scripts/assets.mjs); the colours,
 * the light and the wind are this world's own (materials.ts). Each kind is drawn in one go,
 * however many there are.
 */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type ShaderMaterial,
} from 'three';
import type { TreeKind } from '../content/river.ts';
import { MILLIMETRE, type Nature } from './assets.ts';
import { ROCK, rockUniforms } from './ground.ts';
import { createShadow, createSurface, type Air, type SurfaceOptions } from './materials.ts';
import { ink } from './palette.ts';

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
  alpha = cover * inTheWay(vWorld);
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

export interface Plants {
  /** Many of one shape. `own` is what each one's `aOwn` holds beside its tint. */
  add(options: {
    readonly shape: string;
    readonly material: 'bark' | 'leaves' | 'stone';
    readonly all: readonly Standing[];
    readonly own: (
      one: Standing,
    ) => readonly [Color, number] | readonly [number, number, number, number];
    readonly shadow: boolean;
  }): InstancedMesh | undefined;
  /** Trees of every kind, close by or far away. */
  trees(all: readonly (Standing & { readonly kind: TreeKind })[], near: boolean): InstancedMesh[];
  dispose(): void;
}

export function createPlants(air: Air, nature: Nature): Plants {
  const leaves = leafOptions(nature.leaves);
  const materials = {
    bark: createSurface(air, barkOptions),
    leaves: createSurface(air, leaves),
    stone: createSurface(air, stoneOptions),
  };
  const shadows: Record<keyof typeof materials, ShaderMaterial> = {
    bark: createShadow(air, barkOptions),
    leaves: createShadow(air, leaves),
    stone: createShadow(air, stoneOptions),
  };
  const meshes: InstancedMesh[] = [];

  const add: Plants['add'] = ({ shape, material, all, own, shadow }) => {
    if (all.length === 0) return undefined;
    // The same corners, with this crowd's own numbers beside them.
    const geometry = new BufferGeometry().copy(nature.shape(shape));
    const card = geometry.getAttribute('color');
    if (card) {
      geometry.setAttribute('aCard', card);
      geometry.deleteAttribute('color');
    }
    const owned = new Float32Array(all.length * 4);
    const mesh = new InstancedMesh(geometry, materials[material], all.length);
    all.forEach((one, i) => {
      const { x, y, z, scale, turn, lean = 0, tall = 1 } = one;
      euler.set(lean, turn, 0, 'YXZ');
      const metres = scale * MILLIMETRE;
      matrix.compose(
        place.set(x, y, z),
        quaternion.setFromEuler(euler),
        size.set(metres, metres * tall, metres),
      );
      mesh.setMatrixAt(i, matrix);
      const values = own(one);
      if (values.length === 2) owned.set([values[0].r, values[0].g, values[0].b, values[1]], i * 4);
      else owned.set(values, i * 4);
    });
    geometry.setAttribute('aOwn', new InstancedBufferAttribute(owned, 4));
    mesh.name = shape;
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    mesh.customDepthMaterial = shadows[material];
    mesh.computeBoundingSphere();
    meshes.push(mesh);
    return mesh;
  };

  return {
    add,
    trees(all, near) {
      const made: (InstancedMesh | undefined)[] = [];
      for (const [kind, { tints, sway }] of Object.entries(CROWNS)) {
        const those = all.filter((tree) => tree.kind === kind);
        const far = near ? '' : '-far';
        // A larger tree is stiffer for its size, and moves as far at its top.
        const give = ({ scale }: Standing) => sway / scale;
        made.push(
          add({
            shape: `${kind}-trunk${far}`,
            material: 'bark',
            all: those,
            own: (tree) => [NOTHING, give(tree)],
            shadow: near,
          }),
        );
        if (kind === 'bare') continue;
        made.push(
          add({
            shape: `${kind}-leaves${far}`,
            material: 'leaves',
            all: those,
            own: (tree) => [
              tree.tint ?? (tints[Math.floor(tree.turn * 53) % tints.length] as Color),
              give(tree),
            ],
            shadow: near,
          }),
        );
      }
      return made.filter((mesh) => mesh !== undefined);
    },
    dispose() {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      for (const one of [...Object.values(materials), ...Object.values(shadows)]) one.dispose();
    },
  };
}
