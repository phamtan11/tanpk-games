/**
 * The Wanderer's cloak: real cloth (logic/cloth.ts) that hangs from the shoulders to the ankles,
 * open in front. It trails behind on the walk, swings on when they stop, and stirs in the wind.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  Vector3,
  type Matrix4,
  type ShaderMaterial,
} from 'three';
import {
  CLOTH_STEP,
  clothNormals,
  createCloth,
  hangCloth,
  stepCloth,
  turnCloth,
  type Balls,
} from '../logic/cloth.ts';
import { turned } from '../logic/walk.ts';
import { createShadow, createSurface, type Air, type SurfaceOptions } from './materials.ts';
import { ink } from './palette.ts';

const COLUMNS = 25;
const ROWS = 14;
/** The first rows lie under the mantle and go with the shoulders. */
const HELD = 3;
/** From the shoulders to the ankles, in the Wanderer's own space: they look along +z. */
const TOP = 1.16;
const HEM = 0.09;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Hanging still, around the back: the middle column is the spine. */
function rest(column: number, row: number): [number, number, number] {
  const t = row / (ROWS - 1);
  const side = (column / (COLUMNS - 1)) * 2 - 1;
  const angle = side * mix(1.95, 1.8, t);
  // Folds that open towards the hem.
  const fold = 1 + 0.17 * Math.max(0, t - 0.12) ** 0.7 * Math.cos(column * 1.57);
  const wide = mix(0.205, 0.345, t ** 0.62) * fold;
  const deep = mix(0.118, 0.315, t ** 0.72) * fold;
  return [
    Math.sin(angle) * wide,
    mix(TOP, HEM, t) + 0.05 * t * (1 - Math.cos(angle)) * 0.5,
    -Math.cos(angle) * deep - 0.012,
  ];
}

const options = {
  name: 'cloak',
  uniforms: {
    uCloak: { value: ink('teal', 'river', 0.12) },
    uFolds: { value: ink('teal', 'night', 0.5) },
    uLining: { value: ink('teal', 'lavender', 0.12).lerp(ink('night'), 0.4) },
    uTrim: { value: ink('gold', 'mist', 0.2) },
  },
  parameters: { side: DoubleSide },
  vertexHead: 'varying vec2 vPiece;',
  vertex: /* glsl */ `
  vPiece = uv;
  // The tunic is a coarse figure and the cloak a coarse net: here and there a corner of one comes
  // through the other. Seen from outside, the cloak is drawn a little nearer than it is, and under
  // the mantle a little further away, so what covers the other always does.
  vec3 toCamera = cameraPosition - world.xyz;
  float outside = smoothstep(-0.25, 0.1, dot(normalAt, normalize(toCamera)));
  world.xyz += normalize(toCamera) * outside * mix(-0.09, 0.065, smoothstep(0.2, 0.34, uv.y));
`,
  fragmentHead: /* glsl */ `
uniform vec3 uCloak;
uniform vec3 uFolds;
uniform vec3 uLining;
uniform vec3 uTrim;
varying vec2 vPiece;
`,
  fragment: /* glsl */ `
  if (notTooNear(vWorld) < grain(gl_FragCoord.xy)) discard;
  // The normals point outwards, whichever way the triangles run.
  bool inner = gl_FrontFacing;
  if (inner) normalAt = -normalAt;
  vec4 weave = texture2D(uNoise, vPiece * vec2(2.2, 1.7));
  colour = mix(uFolds, uCloak, 0.62 + 0.4 * (weave.r - 0.4) + 0.12 * weave.g);
  if (inner) colour = uLining;
  // A band along the hem and up both edges, with small stitches inside it.
  float edge = min(1.0 - vPiece.y, min(vPiece.x, 1.0 - vPiece.x) * 1.5);
  float width = fwidth(edge) + 0.002;
  float band = smoothstep(width, 0.0, abs(edge - 0.034) - 0.01);
  float run = 1.0 - vPiece.y < min(vPiece.x, 1.0 - vPiece.x) * 1.5 ? vPiece.x * 44.0 : vPiece.y * 34.0;
  float stitches = smoothstep(width, 0.0, abs(edge - 0.07) - 0.006) * step(0.45, fract(run));
  if (!inner) colour = mix(colour, uTrim * 0.85, max(band, stitches * 0.8));
  open = mix(1.0, 0.7, vPiece.y * 0.4) * (inner ? 0.55 : 1.0);
  thin = 0.12;
`,
} satisfies SurfaceOptions;

export interface CloakStep {
  /** The chest: the cloak hangs from it. */
  readonly chest: Matrix4;
  /** The way they face, in radians: when it changes, the cloak goes round with them. */
  readonly facing: number;
  readonly balls: Balls;
  readonly floor: number;
  readonly wind: Vector3;
  /** How long it hangs, as a part of its length: it's gathered up to sit down. */
  readonly length: number;
}

export interface Cloak {
  readonly mesh: Mesh;
  /** Hangs it on the shoulders at once, still. */
  settle(step: CloakStep): void;
  update(step: CloakStep, delta: number): void;
  dispose(): void;
}

/** `chestRest` turns the Wanderer's own space, standing straight, into the chest's. */
export function createCloak(air: Air, chestRest: Matrix4): Cloak {
  const cloth = createCloth(COLUMNS, ROWS, HELD, rest);
  const shape = cloth.position.slice();
  const normal = new Float32Array(shape.length);
  const held = new Float32Array(cloth.held * 3);
  const last = held.slice();
  const aim = held.slice();
  const point = new Vector3();
  let left = 0;
  /** The way they faced at the last step. */
  let faced = 0;

  const geometry = new BufferGeometry();
  const position = new BufferAttribute(cloth.position, 3).setUsage(DynamicDrawUsage);
  const facing = new BufferAttribute(normal, 3).setUsage(DynamicDrawUsage);
  const uv = new Float32Array(COLUMNS * ROWS * 2);
  const index: number[] = [];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLUMNS; c += 1) {
      const n = r * COLUMNS + c;
      uv.set([c / (COLUMNS - 1), r / (ROWS - 1)], n * 2);
      if (c < COLUMNS - 1 && r < ROWS - 1) {
        index.push(n, n + COLUMNS, n + 1, n + 1, n + COLUMNS, n + COLUMNS + 1);
      }
    }
  }
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', facing);
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setIndex(index);

  const material: ShaderMaterial = createSurface(air, options);
  const shadow = createShadow(air, { ...options, vertex: 'vPiece = uv;' });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'cloak';
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.customDepthMaterial = shadow;

  /** Where a point of the shape at rest is, for a chest that's there. */
  const worn = (n: number, chest: Matrix4) =>
    point
      .fromArray(shape, n * 3)
      .applyMatrix4(chestRest)
      .applyMatrix4(chest);
  const show = () => {
    clothNormals(cloth, normal);
    position.needsUpdate = true;
    facing.needsUpdate = true;
  };
  const step = (given: CloakStep) =>
    stepCloth(cloth, {
      held,
      balls: given.balls,
      floor: given.floor,
      wind: given.wind,
      length: given.length,
    });

  return {
    mesh,
    settle(given) {
      const all = new Float32Array(shape.length);
      for (let n = 0; n < shape.length / 3; n += 1) worn(n, given.chest).toArray(all, n * 3);
      hangCloth(cloth, all);
      held.set(all.subarray(0, held.length));
      last.set(held);
      for (let i = 0; i < 90; i += 1) step(given);
      left = 0;
      faced = given.facing;
      show();
    },
    update(given, delta) {
      for (let n = 0; n < cloth.held; n += 1) worn(n, given.chest).toArray(aim, n * 3);
      left += delta;
      const steps = Math.min(6, Math.floor(left / CLOTH_STEP));
      if (steps > 0) left = Math.min(CLOTH_STEP, left - steps * CLOTH_STEP);
      const turn = turned(given.facing - faced) / Math.max(1, steps);
      const { 12: x = 0, 14: z = 0 } = given.chest.elements;
      // The shoulders move on evenly over the steps, or the cloth would feel a jerk every frame.
      for (let i = 1; i <= steps; i += 1) {
        turnCloth(cloth, x, z, turn);
        for (let n = 0; n < held.length; n += 1) held[n] = mix(last[n]!, aim[n]!, i / steps);
        step(given);
      }
      if (steps > 0) {
        last.set(aim);
        faced = given.facing;
        show();
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      shadow.dispose();
    },
  };
}
