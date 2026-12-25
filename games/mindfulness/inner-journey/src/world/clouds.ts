/**
 * Soft clouds between the islands, and the spray where water falls. Each is a flat patch that
 * always faces the camera, with an outline of noise that slowly changes, so nothing has an edge.
 */
import {
  BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
  type Camera,
} from 'three';
import { FRAGMENT_AIR, type Air } from './materials.ts';

export interface Puff {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Metres across, and how high for its width. */
  readonly size: number;
  readonly flat: number;
  /** How thick it is, 0 to 1. */
  readonly thick: number;
  /** 0 is cloud, drifting slowly. 1 is spray, which rises. */
  readonly spray?: number;
  /** From how many metres on all of it can be seen. Nearer, it goes, and nobody walks into it. */
  readonly clear?: number;
}

const VERTEX = /* glsl */ `
attribute vec4 aPuff;
attribute vec4 aKind;
uniform float uTime;
uniform vec3 uWind;
varying vec2 vAt;
varying vec3 vWorld;
varying vec4 vKind;
void main() {
  float own = fract(aPuff.x * 0.137 + aPuff.z * 0.071);
  vec3 centre = aPuff.xyz;
  // Clouds go with the wind and come back, over minutes.
  centre.xz += uWind.xz * 5.0 * sin(uTime * 0.021 + own * 6.28) * (1.0 - aKind.z);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = mix(vec3(0.0, 1.0, 0.0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.6);
  vWorld = centre + right * position.x * aPuff.w + normalize(up) * position.y * aPuff.w * aKind.x;
  vAt = position.xy;
  vKind = vec4(own, aKind.y, aKind.z, aKind.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
${FRAGMENT_AIR}
uniform vec3 uPuff;
uniform vec3 uPuffShade;
uniform float uAmount;
varying vec2 vAt;
varying vec3 vWorld;
varying vec4 vKind;
void main() {
  float out_ = length(vAt);
  if (out_ > 1.0) discard;
  float own = vKind.x;
  vec2 drift = vec2(0.004, mix(0.002, -0.05, vKind.z)) * uTime;
  vec2 at = vAt * vec2(0.24, 0.17) + own * vec2(7.3, 3.1);
  float shape = texture2D(uNoise, at + drift).r * 0.62 + texture2D(uNoise, at * 2.3 - drift * 0.6).a * 0.38;
  float body = smoothstep(0.0, 0.75, (1.0 - out_) * (0.55 + 1.05 * shape) - 0.2 * out_);
  float away = length(vWorld - cameraPosition);
  // Nobody walks into the edge of a patch: it's gone before the camera reaches it.
  float alpha = body * vKind.y * smoothstep(0.21, 1.0, away / vKind.w) * uAmount;
  if (alpha < 0.004) discard;
  vec3 direction = (vWorld - cameraPosition) / away;
  float towards = max(dot(direction, uSun), 0.0);
  // Its upper side has the light. Against the sun, all of it glows.
  float light = clamp(0.5 + 0.6 * vAt.y + 0.5 * (shape - 0.5), 0.0, 1.0);
  vec3 colour = mix(uPuffShade, uPuff, light);
  colour = mix(colour, uMistSun * 1.1, 0.55 * towards * towards);
  gl_FragColor = finished(mix(colour, horizon(direction), 1.0 - exp(-away * 0.006)), alpha);
}
`;

export interface Clouds {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** How much of them there is, 0 to 1. */
  setAmount(amount: number): void;
  /** Every frame: what's further away is drawn first. */
  update(camera: Camera): void;
  dispose(): void;
}

/** How far the camera goes before they're put in order again, in metres. */
const SORT = 3;

export function createClouds(air: Air, puffs: readonly Puff[]): Clouds {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3),
  );
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const places = new InstancedBufferAttribute(new Float32Array(puffs.length * 4), 4);
  const kinds = new InstancedBufferAttribute(new Float32Array(puffs.length * 4), 4);
  geometry.setAttribute('aPuff', places);
  geometry.setAttribute('aKind', kinds);
  geometry.instanceCount = puffs.length;
  const sorted = [...puffs];
  const from = new Vector3(Infinity, 0, 0);

  const material = new ShaderMaterial({
    name: 'clouds',
    uniforms: {
      ...air.uniforms,
      uAmount: { value: 1 },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'clouds';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    setAmount(amount) {
      material.uniforms['uAmount']!.value = amount;
      mesh.visible = amount > 0.004;
    },
    update({ position }) {
      if (from.distanceTo(position) < SORT) return;
      from.copy(position);
      const away = ({ x, y, z }: Puff) =>
        (x - position.x) ** 2 + (y - position.y) ** 2 + (z - position.z) ** 2;
      sorted.sort((a, b) => away(b) - away(a));
      sorted.forEach(({ x, y, z, size, flat, thick, spray = 0, clear = 14 }, i) => {
        places.setXYZW(i, x, y, z, size);
        kinds.setXYZW(i, flat, thick, spray, clear);
      });
      places.needsUpdate = kinds.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
