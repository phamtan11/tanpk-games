/**
 * Small things in the air: dust that shows in the sun, and petals that come down from the big tree
 * at the start. All of them are points moved by the shader, in one go.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import { createRng } from '../logic/noise.ts';
import { FRAGMENT_AIR, VERTEX_AIR, type Air } from './materials.ts';
import { ink } from './palette.ts';

/** The most there ever are. */
const DUST = 400;
const PETALS = 46;

export interface Motes {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  /** How many specks of dust are drawn. The petals always are. */
  setCount(count: number): void;
  resize(height: number, pixelRatio: number): void;
  dispose(): void;
}

/** `tree` is where the petals come from: the middle of its crown, and how far it reaches. */
export function createMotes(
  air: Air,
  tree: { readonly at: Vector3; readonly reach: number; readonly foot: number },
): Motes {
  const rng = createRng('inner-journey/motes');
  const seeds = new Float32Array((DUST + PETALS) * 4);
  const kinds = new Float32Array(DUST + PETALS);
  for (let i = 0; i < DUST + PETALS; i += 1) {
    seeds.set([rng.next(), rng.next(), rng.next(), rng.next()], i * 4);
    // The petals come first, so that drawing fewer points leaves out dust.
    kinds[i] = i < PETALS ? 1 : 0;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(seeds.length), 4));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 4));
  geometry.setAttribute('aKind', new BufferAttribute(kinds, 1));

  const material = new ShaderMaterial({
    name: 'motes',
    uniforms: {
      ...air.uniforms,
      uTree: { value: tree.at },
      uReach: { value: new Vector2(tree.reach, tree.foot) },
      uPetal: { value: ink('blossom', 'mist', 0.35) },
      /** How many pixels a metre is at a distance of one. */
      uMetre: { value: 900 },
    },
    vertexShader: /* glsl */ `
${VERTEX_AIR}
attribute vec4 aSeed;
attribute float aKind;
uniform vec3 uTree;
uniform vec2 uReach;
uniform float uMetre;
uniform float uDusk;
varying vec4 vMote;
varying vec3 vWorld;
void main() {
  vec3 world;
  float seen;
  float size;
  if (aKind < 0.5) {
    // Dust fills a box around the camera and never leaves it: what goes out on one side comes in
    // on the other.
    vec3 box = vec3(18.0, 7.0, 18.0);
    vec3 drift = vec3(uWind.x * 0.16, 0.035, uWind.z * 0.16) * uTime;
    drift += 0.35 * sin(uTime * (0.21 + 0.2 * aSeed.w) + aSeed.yzx * 40.0);
    world = mod(aSeed.xyz * box + drift - cameraPosition, box) - 0.5 * box + cameraPosition;
    vec3 edge = abs(world - cameraPosition) / (0.5 * box);
    seen = 1.0 - smoothstep(0.6, 1.0, max(edge.x, max(edge.y, edge.z)));
    // It only shows against the light.
    float towards = max(dot(normalize(world - cameraPosition), uSun), 0.0);
    seen *= 0.12 + 0.88 * sq(towards);
    seen *= 0.55 + 0.45 * sin(uTime * (0.6 + aSeed.w) + aSeed.x * 60.0);
    size = 0.012 + 0.012 * aSeed.w;
    // Fireflies: one in four of them, larger, each with a slow light of its own. They keep low.
    float glows = sq(max(0.0, sin(uTime * (0.35 + 0.4 * aSeed.y) + aSeed.x * 60.0)));
    float firefly = step(0.75, fract(aSeed.w * 7.3)) * smoothstep(1.6, 0.2, world.y - uWalker.y - 1.0);
    seen = mix(seen, firefly * glows * (1.0 - smoothstep(0.6, 1.0, max(edge.x, edge.z))), uDusk);
    size = mix(size, 0.045, uDusk);
  } else {
    // A petal lets go, sails down, and is gone before it reaches the ground.
    float height = uTree.y - uReach.y;
    float seconds = height / (0.42 + 0.16 * aSeed.w);
    float t = fract(aSeed.x + uTime / seconds);
    float angle = aSeed.y * 6.2832;
    float out_ = uReach.x * sqrt(aSeed.z);
    world = uTree + vec3(cos(angle) * out_, -t * height, sin(angle) * out_);
    world.xz += uWind.xz * t * seconds * 0.24;
    world.xz += 0.4 * vec2(sin(uTime * 0.9 + aSeed.w * 30.0), cos(uTime * 0.7 + aSeed.x * 30.0)) * min(1.0, t * 5.0);
    seen = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.9, 0.98, t));
    size = 0.05 + 0.02 * aSeed.w;
  }
  vec4 view = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * view;
  float away = max(-view.z, 0.1);
  gl_PointSize = clamp(size * uMetre / away, 1.5, 40.0);
  // Nothing drifts right into the player's eye.
  seen *= smoothstep(0.5, 1.6, away);
  vMote = vec4(seen, aKind, uTime * (1.1 + aSeed.w) + aSeed.x * 6.2832, aSeed.z);
  vWorld = world;
}
`,
    fragmentShader: /* glsl */ `
${FRAGMENT_AIR}
uniform vec3 uPetal;
uniform float uDusk;
varying vec4 vMote;
varying vec3 vWorld;
void main() {
  vec2 at = gl_PointCoord * 2.0 - 1.0;
  if (vMote.y < 0.5) {
    float round_ = sq(max(0.0, 1.0 - length(at)));
    // Light added to what's behind it.
    gl_FragColor = vec4(mix(uSunLight * 0.42, uLanternLight * vec3(0.9, 1.0, 0.75), uDusk) * round_ * vMote.x, 0.0);
    return;
  }
  // A petal turns as it falls: a leaf shape that's narrower when it's seen from the side.
  float turn = vMote.z;
  at = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * at;
  at.y /= 0.32 + 0.4 * abs(sin(turn * 1.7));
  float shape = 1.0 - smoothstep(0.72, 0.9, length(at) + 0.25 * at.x * at.x);
  float cover = shape * vMote.x;
  if (cover < 0.02) discard;
  vec3 colour = uPetal * (uSkyLight * 0.9 + uSunLight * (0.32 + 0.2 * vMote.w));
  gl_FragColor = finished(inMist(colour, vWorld), 1.0);
  gl_FragColor *= cover;
}
`,
    transparent: true,
    depthWrite: false,
    // The colours come multiplied: dust adds light, a petal covers.
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const points = new Points(geometry, material);
  points.name = 'motes';
  points.frustumCulled = false;
  points.renderOrder = 4;

  return {
    points,
    setCount: (count) => geometry.setDrawRange(0, PETALS + Math.min(DUST, count)),
    resize(height, pixelRatio) {
      material.uniforms['uMetre']!.value =
        (height * pixelRatio) / (2 * Math.tan((25 * Math.PI) / 180));
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
