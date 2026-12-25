/**
 * The light of River Breathing: a soft ball of light over the water that grows and shrinks, and
 * its own path of light on the river below it. With less motion it keeps its size, and brightens
 * and dims instead.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { shining } from './glows.ts';
import type { Air } from './materials.ts';

/** Its radius empty and full, and the one it keeps with less motion, in metres. */
const SMALL = 0.38;
const LARGE = 1.22;
const STEADY = 0.86;
/** How high its middle is above the water. */
export const HIGH = 2.35;
/** The picture reaches this many radii out, for the light around it. */
const AROUND = 3.4;

export interface OrbStep {
  readonly camera: PerspectiveCamera;
  /** How much of it is there: it comes and goes softly. */
  readonly there: number;
  /** How full the breath is, 0 to 1. */
  readonly full: number;
  /** Less motion. */
  readonly still: boolean;
}

export interface Orb {
  readonly group: Group;
  update(step: OrbStep): void;
  dispose(): void;
}

const square = (corners: readonly number[]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  return geometry;
};

/** `at` is the place on the water that it hangs over. */
export function createOrb(air: Air, at: Vector3): Orb {
  const uniforms = {
    uBall: { value: 0 },
    uBright: { value: 0 },
    uHeart: { value: new Color('#fff8e6') },
    uRim: { value: new Color('#f3b04a') },
    uAround: { value: new Color('#ffb347') },
  };
  const ball = new Mesh(
    square([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]),
    shining(
      air,
      'orb',
      {
        vertex: /* glsl */ `
uniform float uBall;
varying vec2 vAt;
varying float vFar;
void main() {
  vAt = position.xy * ${AROUND.toFixed(1)};
  vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  view.xy += position.xy * uBall * ${AROUND.toFixed(1)};
  vFar = exp(-uMistShape.x * max(-view.z, 0.1));
  gl_Position = projectionMatrix * view;
}
`,
        fragment: /* glsl */ `
uniform float uBright;
uniform vec3 uHeart;
uniform vec3 uRim;
uniform vec3 uAround;
varying vec2 vAt;
varying float vFar;
void main() {
  float out_ = length(vAt);
  float inside = smoothstep(1.0, 0.94, out_);
  // Something slow moves in it, like light on the ceiling of a room by the water.
  float round = sqrt(max(0.0, 1.0 - min(out_, 1.0) * min(out_, 1.0)));
  vec2 over = vAt * (0.62 - 0.2 * round);
  float drift = texture2D(uNoise, over * 0.17 + uTime * vec2(0.011, 0.007)).r * 0.6
    + texture2D(uNoise, over * 0.31 - uTime * vec2(0.006, 0.013)).g * 0.4;
  vec3 body = mix(uRim, uHeart, smoothstep(0.02, 0.8, round + 0.4 * (drift - 0.5)));
  body *= 1.0 + 0.16 * (drift - 0.45);
  // The light around it goes out softly, and is gone well before the picture's edge.
  float past = max(0.0, out_ - 0.96);
  float halo = (0.46 * exp(-past * 5.0) + 0.17 * exp(-past * 1.5)) * smoothstep(${AROUND.toFixed(1)}, 1.4, out_);
  float covers = mix(0.62 * halo, 0.96, inside);
  // Like every light here, what's around it is added to the picture as it is.
  vec3 colour = mix(uAround * halo, linearToOutputTexel(vec4(min(body, 1.0), 1.0)).rgb, inside);
  gl_FragColor = vec4(colour * uBright, covers * min(1.0, uBright)) * vFar;
}
`,
      },
      uniforms,
    ),
  );
  ball.name = 'orb';
  ball.position.copy(at).y += HIGH;
  ball.frustumCulled = false;
  ball.renderOrder = 3;

  const path = new Mesh(
    square([-1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0, 1]),
    shining(
      air,
      'orb-path',
      {
        vertex: /* glsl */ `
varying vec2 vAt;
varying vec3 vPlace;
varying float vFar;
void main() {
  vAt = position.xz;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPlace = world.xyz;
  vec4 view = viewMatrix * world;
  vFar = exp(-uMistShape.x * max(-view.z, 0.1));
  gl_Position = projectionMatrix * view;
}
`,
        fragment: /* glsl */ `
uniform float uBright;
uniform vec3 uRim;
varying vec2 vAt;
varying vec3 vPlace;
varying float vFar;
void main() {
  // The water breaks it into pieces, more so away from the middle.
  vec4 swell = texture2D(uRipples, vPlace.xz * 0.16 + uTime * vec2(0.013, 0.02));
  vec4 small = texture2D(uRipples, vPlace.xz * vec2(0.5, 0.34) - uTime * vec2(0.021, 0.034));
  vec2 bent = vAt + (swell.rg - 0.5) * vec2(0.42, 0.24) + (small.rg - 0.5) * vec2(0.6, 0.3);
  float light = exp(-dot(bent, bent) * 3.4) * smoothstep(1.0, 0.72, length(vAt));
  light *= 0.62 + 0.9 * smoothstep(0.42, 0.72, small.b);
  gl_FragColor = vec4(uRim * light * uBright * vFar * 0.72, light * 0.25 * vFar * min(1.0, uBright));
}
`,
      },
      uniforms,
    ),
  );
  path.name = 'orb-path';
  path.frustumCulled = false;
  path.renderOrder = 2;

  const group = new Group();
  group.name = 'orb';
  group.add(ball, path);
  group.visible = false;
  const eye = new Vector3();

  return {
    group,
    update({ camera, there, full, still }) {
      group.visible = there > 0.004;
      if (!group.visible) return;
      const radius = still ? STEADY : SMALL + (LARGE - SMALL) * full;
      uniforms.uBall.value = radius * (0.72 + 0.28 * there);
      uniforms.uBright.value = there * (still ? 0.34 + 0.72 * full : 0.84 + 0.2 * full);
      // Where the water shows it: on the way from the eye to its picture below the surface.
      eye.copy(camera.position);
      const above = Math.max(0.2, eye.y - at.y);
      const part = above / (above + HIGH);
      path.position.set(eye.x + (at.x - eye.x) * part, at.y + 0.02, eye.z + (at.z - eye.z) * part);
      path.rotation.y = Math.atan2(eye.x - at.x, eye.z - at.z);
      path.scale.set(1.25 * radius + 0.35, 1, 2.5 * radius + 1.2);
    },
    dispose() {
      for (const mesh of [ball, path]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
