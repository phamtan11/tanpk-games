/**
 * Everything that shines by itself, other than the lantern: soft round lights that always face
 * the camera, all of them drawn in one go. Whoever has a light puts it there again every frame.
 */
import {
  BufferAttribute,
  Color,
  CustomBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  type ShaderMaterialParameters,
  type Vector3,
} from 'three';
import { FRAGMENT_AIR, VERTEX_AIR, type Air, type Uniforms } from './materials.ts';
import { ink } from './palette.ts';

/** The colours that things shine in. */
export const SHINE = {
  gold: ink('gold', 'mist', 0.35).multiplyScalar(1.5),
  warm: new Color('#ffb65c').multiplyScalar(1.5),
  lavender: ink('lavender', 'mist', 0.45).multiplyScalar(1.4),
  /** Only what others left behind: cool, where the lantern, the Guide and the sun are warm. */
  pale: ink('mist', 'river', 0.3).multiplyScalar(1.6),
} as const;

/** The most lights there can be at once. */
const MOST = 160;

/**
 * For whatever adds light to the picture, and may cover it a little too: against a bright sky,
 * light alone wouldn't show. The colour comes multiplied with how much it covers.
 */
export const shining = (
  air: Air,
  name: string,
  shaders: { readonly vertex: string; readonly fragment: string },
  uniforms: Uniforms = {},
  parameters: ShaderMaterialParameters = {},
): ShaderMaterial =>
  new ShaderMaterial({
    ...parameters,
    name,
    uniforms: { ...air.uniforms, ...uniforms },
    vertexShader: VERTEX_AIR + shaders.vertex,
    fragmentShader: FRAGMENT_AIR + shaders.fragment,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });

export interface Glows {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** One light, for this frame: how large it is in metres, and how bright (1 is a lantern). */
  put(at: Vector3, size: number, colour: Color, bright: number): void;
  /** All the lights of this frame are there. */
  settle(): void;
  dispose(): void;
}

export function createGlows(air: Air): Glows {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3),
  );
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const places = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  const colours = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  for (const attribute of [places, colours]) attribute.setUsage(DynamicDrawUsage);
  geometry.setAttribute('aPlace', places);
  geometry.setAttribute('aColour', colours);
  geometry.instanceCount = 0;
  const material = shining(air, 'glows', {
    vertex: /* glsl */ `
attribute vec4 aPlace;
attribute vec3 aColour;
varying vec2 vAt;
varying vec3 vColour;
varying vec3 vPlace;
varying float vFar;
void main() {
  vAt = position.xy;
  vPlace = aPlace.xyz;
  vec4 view = viewMatrix * vec4(aPlace.xyz, 1.0);
  float away = max(-view.z, 0.1);
  // A little nearer to the camera, so what it shines from doesn't cut through it.
  view.xyz *= 1.0 - min(0.5 * aPlace.w, 0.3) / max(away, 1.0);
  view.xy += position.xy * aPlace.w;
  vColour = aColour * smoothstep(0.3, 1.0, away);
  vFar = exp(-uMistShape.x * away);
  gl_Position = projectionMatrix * view;
}
`,
    fragment: /* glsl */ `
varying vec2 vAt;
varying vec3 vColour;
varying vec3 vPlace;
varying float vFar;
void main() {
  float near = max(0.0, 1.0 - length(vAt));
  // A wide soft light around a small bright heart.
  float wide = near * near * (0.22 + 0.5 * near * near);
  float heart = smoothstep(0.8, 0.96, near);
  // Not in front of the Wanderer.
  float shown = vFar * inTheWay(vPlace);
  float light = (wide + heart) * shown;
  gl_FragColor = vec4(vColour * light, min(0.75, 0.7 * heart + 0.35 * wide) * shown * min(1.0, vColour.r));
}
`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'glows';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  let count = 0;
  return {
    mesh,
    put({ x, y, z }, size, { r, g, b }, bright) {
      if (count === MOST || bright < 0.004) return;
      places.setXYZW(count, x, y, z, size);
      colours.setXYZ(count, r * bright, g * bright, b * bright);
      count += 1;
    },
    settle() {
      geometry.instanceCount = count;
      mesh.visible = count > 0;
      for (const attribute of [places, colours]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
      count = 0;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
