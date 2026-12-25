/**
 * The sky, and the sea of cloud under the islands: a sphere around the camera, coloured by the
 * direction it's looked at. Everything else is drawn over it.
 */
import {
  BackSide,
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { PALETTE } from './palette.ts';

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uMiddle;
uniform vec3 uHorizon;
uniform vec3 uDeep;
uniform vec3 uCloud;
uniform vec3 uGlow;
uniform vec3 uSun;
uniform float uTime;
varying vec3 vDirection;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), u.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float clouds(vec2 p) {
  float sum = 0.0;
  float size = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += size * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    size *= 0.5;
  }
  return sum;
}

void main() {
  vec3 direction = normalize(vDirection);
  float height = direction.y;
  float towardsSun = max(dot(direction, uSun), 0.0);

  vec3 colour = mix(uHorizon, uMiddle, smoothstep(0.0, 0.3, height));
  colour = mix(colour, uZenith, smoothstep(0.2, 0.95, height));

  if (height > 0.0) {
    // High, thin cloud on a flat ceiling, so it gathers towards the horizon.
    vec2 at = direction.xz / (height + 0.12) * vec2(1.1, 2.0) + vec2(uTime * 0.012, uTime * 0.004);
    float veil = smoothstep(0.46, 0.7, clouds(at)) * smoothstep(0.03, 0.2, height);
    colour = mix(colour, uCloud, veil * (0.4 + 0.35 * towardsSun));
  } else {
    // The sea of cloud, a long way down. Its tops catch the light on the side of the sun.
    vec2 at = direction.xz / (0.035 - height) * 0.8 + vec2(uTime * 0.02, 0.0);
    float tops = clouds(at);
    float lit = clamp(0.5 + 3.0 * (tops - clouds(at + normalize(uSun.xz) * 0.22)), 0.0, 1.0);
    vec3 sea = mix(uDeep, uCloud, smoothstep(0.25, 0.7, tops) * 0.55 + lit * 0.45);
    colour = mix(uHorizon, sea, smoothstep(0.0, 0.2, -height));
  }

  // The sun: no disc, only light, brightest where the sun is and warming the mist far around it.
  colour += uGlow * (0.16 * pow(towardsSun, 5.0) + 0.3 * pow(towardsSun, 48.0));
  colour += vec3(1.0, 0.93, 0.78) * 0.9 * pow(towardsSun, 900.0);

  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
  // A little grain, finer than one step of colour, so the gradient has no bands.
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
}
`;

export interface Sky {
  readonly mesh: Mesh;
  update(time: number): void;
  dispose(): void;
}

/** A clear early morning, with the sun low on the right. */
export function createSky(): Sky {
  const mist = new Color(PALETTE.mist);
  const uniforms = {
    uZenith: { value: new Color(PALETTE.river).lerp(new Color(PALETTE.teal), 0.35) },
    uMiddle: { value: new Color(PALETTE.river).lerp(mist, 0.45) },
    uHorizon: { value: new Color(PALETTE.gold).lerp(mist, 0.62) },
    uDeep: { value: new Color(PALETTE.river).lerp(mist, 0.3) },
    uCloud: { value: mist.clone().lerp(new Color(PALETTE.gold), 0.12) },
    uGlow: { value: new Color(PALETTE.gold) },
    uSun: { value: new Vector3(0.55, 0.2, -1).normalize() },
    uTime: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: BackSide,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(new SphereGeometry(1, 32, 16), material);
  mesh.name = 'sky';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  // Always around the camera, wherever it goes, so the sky has no distance.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.matrixWorld.copyPosition((camera as PerspectiveCamera).matrixWorld);
  };
  return {
    mesh,
    update(time) {
      uniforms.uTime.value = time;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
