/**
 * What every surface in the world shares: one sun, one mist, one wind, one lantern. A material
 * says only what's its own, its colour and how it moves, and gets the rest from here. That's what
 * makes a rock from one maker and grass from another look like one place
 * (docs/inner-journey/technical-spec.md, "Rendering").
 */
import {
  Color,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
  Vector4,
  type IUniform,
  type ShaderMaterialParameters,
} from 'three';
import { smoothstep } from '../logic/noise.ts';
import { PALETTE } from './palette.ts';
import type { Textures } from './textures.ts';

export type Uniforms = Record<string, IUniform>;

/** The sun is low, ahead and to the right of someone looking at the falls. */
export const SUN = new Vector3(0.56, 0.37, -1).normalize();

const tint = (hex: string) => new Color(hex);

/** The values the whole world shares. Every material holds these same objects. */
export interface Air {
  readonly uniforms: {
    readonly uTime: IUniform<number>;
    /** Where the Wanderer stands: grass bends away, water ripples. */
    readonly uWalker: IUniform<Vector3>;
    /** Where the lantern hangs, and how bright it is. */
    readonly uLantern: IUniform<Vector4>;
  } & Uniforms;
  /** How hard the wind blows at a place now, 0 to 1: the same gust that the shaders see. */
  gust(x: number, z: number): number;
}

/** An early morning: a warm, low sun, and cool light from everywhere else. */
export function createAir(textures: Textures): Air {
  const mist = tint(PALETTE.mist);
  const uTime = { value: 0 };
  const uWind = { value: new Vector3(0.85, 0, 0.52) };
  return {
    gust(x, z) {
      const gone = uTime.value * 0.034;
      const { x: wx, z: wz } = uWind.value;
      return smoothstep(0.38, 0.78, textures.broad(x * 0.021 - wx * gone, z * 0.021 - wz * gone));
    },
    uniforms: {
      uTime,
      uNoise: { value: textures.noise },
      uRipples: { value: textures.ripples },
      uSun: { value: SUN },
      uSunLight: { value: tint('#ffcf8a').multiplyScalar(2.35) },
      uSkyLight: { value: tint('#8fc0c4').multiplyScalar(0.95) },
      uGroundLight: { value: tint('#7a7f5c').multiplyScalar(0.5) },
      uMist: { value: tint(PALETTE.river).lerp(mist, 0.68) },
      uMistSun: { value: tint(PALETTE.gold).lerp(mist, 0.5) },
      // How dense it is, how fast it thins with height, and the height it's measured from.
      uMistShape: { value: new Vector3(0.0062, 0.085, 1) },
      uWind,
      uWalker: { value: new Vector3(0, -100, 0) },
      uLantern: { value: new Vector4(0, -100, 0, 0) },
      uLanternLight: { value: tint('#ffb65c').multiplyScalar(1.6) },
    },
  };
}

/** Uniforms, noise and the mist: for every shader, vertex and fragment. */
export const AIR = /* glsl */ `
uniform float uTime;
uniform sampler2D uNoise;
uniform sampler2D uRipples;
uniform vec3 uSun;
uniform vec3 uSunLight;
uniform vec3 uSkyLight;
uniform vec3 uGroundLight;
uniform vec3 uMist;
uniform vec3 uMistSun;
uniform vec3 uMistShape;
uniform vec3 uWind;
uniform vec3 uWalker;
uniform vec4 uLantern;
uniform vec3 uLanternLight;

float sq(float x) { return x * x; }

/** The colour of far away, which the sky has at its edge: warm towards the sun. */
vec3 horizon(vec3 direction) {
  float towards = max(dot(direction, uSun), 0.0);
  return mix(uMist, uMistSun, 0.12 + 0.88 * towards * towards * towards);
}

/** Mist lies low: it's thicker further away and further down. */
vec3 inMist(vec3 colour, vec3 world) {
  vec3 way = world - cameraPosition;
  float distance = length(way);
  float fall = way.y * uMistShape.y;
  float along = abs(fall) < 0.001 ? 1.0 : (1.0 - exp(-fall)) / fall;
  float amount = uMistShape.x * exp(-(cameraPosition.y - uMistShape.z) * uMistShape.y) * distance * along;
  return mix(horizon(way / distance), colour, exp(-amount));
}
`;

/**
 * How the wind moves things: slow gusts that travel over the land, and a sway in between.
 * `gust` has its twin in createAir.
 */
export const WIND = /* glsl */ `
float gust(vec2 at) {
  return smoothstep(0.38, 0.78, textureLod(uNoise, at * 0.021 - uWind.xz * uTime * 0.034, 0.0).r);
}

/** How far something moves that gives way by \`flex\` metres in a full gust. */
vec3 windAt(vec3 world, float flex) {
  float push = gust(world.xz);
  float sway = sin(uTime * 1.9 + world.x * 0.9 + world.z * 0.6) * 0.5
    + sin(uTime * 3.1 + world.x * 1.7 - world.z * 1.3) * 0.25;
  float amount = flex * (0.18 + 0.82 * push + 0.2 * sway);
  return vec3(uWind.x * amount, -0.35 * amount * push, uWind.z * amount);
}
`;

const LIGHT = /* glsl */ `
/** Three soft steps from shade to light, like a painter's. */
float steps(float facing) {
  return 0.45 * smoothstep(-0.08, 0.2, facing) + 0.55 * smoothstep(0.36, 0.7, facing);
}

/**
 * The light on a surface. \`sun\` is how much of the sun reaches it, \`thin\` how much comes through
 * from behind, as through a leaf, and \`open\` how much of the sky it sees.
 */
vec3 lit(vec3 colour, vec3 normal, vec3 toEye, vec3 world, float sun, float thin, float open) {
  vec3 light = mix(uGroundLight, uSkyLight, 0.5 + 0.5 * normal.y) * open;
  light += uSunLight * steps(dot(normal, uSun)) * sun;
  // Looking into the sun, edges catch it and leaves glow.
  float against = max(-dot(toEye, uSun), 0.0);
  float edge = sq(1.0 - max(dot(normal, toEye), 0.0));
  light += uSunLight * sun * against * against * (0.4 * edge * edge + 0.75 * thin);
  // The lantern: a small warm pool.
  vec3 toLantern = uLantern.xyz - world;
  float distance2 = dot(toLantern, toLantern);
  if (distance2 < 36.0) {
    float reach = uLantern.w * sq(1.0 - distance2 / 36.0) / (1.0 + 1.4 * distance2);
    light += uLanternLight * reach * (0.4 + 0.6 * max(dot(normal, normalize(toLantern)), 0.0));
  }
  return colour * light;
}
`;

/** The shadow of the Wanderer on what lies around them. */
const FOOTING = /* glsl */ `
/** Without a shadow map they still have a shadow: a long soft one, away from the sun. */
float simpleShade(vec3 world) {
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    return 1.0;
  #else
    vec2 way = -normalize(uSun.xz);
    vec2 from = world.xz - uWalker.xz;
    float along = clamp(dot(from, way), 0.0, 3.2);
    float off = length(from - way * along);
    return 1.0 - 0.85 * smoothstep(0.36, 0.1, off) * (1.0 - along / 4.4);
  #endif
}

/** The sky can't reach the ground right under someone. */
float underfoot(vec3 world) {
  vec3 from = world - uWalker;
  return 1.0 - 0.42 * exp(-dot(from.xz, from.xz) * 7.0) * step(abs(from.y), 1.0);
}
`;

const FINISH = /* glsl */ `
float grain(vec2 at) {
  return fract(52.9829189 * fract(dot(at, vec2(0.06711056, 0.00583715))));
}

/** 0 for what the camera is all but inside of. */
float notTooNear(vec3 world) {
  return smoothstep(0.35, 1.1, distance(world, cameraPosition));
}

/** 0 for what hangs right in front of the camera, or between it and the Wanderer. */
float inTheWay(vec3 world) {
  vec3 way = world - cameraPosition;
  vec3 line = uWalker + vec3(0.0, 1.0, 0.0) - cameraPosition;
  float along = dot(way, line) / max(dot(line, line), 0.01);
  float off = length(way - line * clamp(along, 0.0, 1.0));
  float clear = dot(line, line) < 100.0 && along < 0.9 ? smoothstep(0.3, 1.1, off) : 1.0;
  return min(clear, notTooNear(world));
}

/** The brightest light rolls off instead of clipping, and a grain too fine to see hides bands. */
vec4 finished(vec3 colour, float alpha) {
  vec3 over = max(colour - 0.68, 0.0);
  colour = min(colour, 0.68) + 0.32 * (1.0 - exp(-over / 0.32));
  vec4 done = linearToOutputTexel(vec4(colour, alpha));
  done.rgb += (grain(gl_FragCoord.xy) - 0.5) / 255.0;
  return done;
}
`;

/** For shaders that don't take light, such as the sky: the mist and the finish. */
export const FRAGMENT_AIR = AIR + FINISH;

export interface SurfaceOptions {
  readonly name: string;
  readonly uniforms?: Uniforms;
  /** Declarations for the vertex shader: attributes, varyings, functions. */
  readonly vertexHead?: string;
  /** Moves `world` and turns `normalAt`, both in the world, and fills its own varyings. */
  readonly vertex?: string;
  readonly fragmentHead?: string;
  /**
   * Sets `colour`, and any of `normalAt`, `thin` (0), `open` (1), `alpha` (1) and `glow` (black).
   * It has `vWorld` and `toEye`.
   */
  readonly fragment: string;
  /** Leaves out parts of the surface, in the picture and in its shadow. It has the varyings only. */
  readonly cut?: string;
  readonly parameters?: Omit<
    ShaderMaterialParameters,
    'uniforms' | 'vertexShader' | 'fragmentShader'
  >;
}

/** Where a corner is in the shadow map. */
const SHADOWED = /* glsl */ `
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vDirectionalShadowCoord[0] = directionalShadowMatrix[0]
      * vec4(vWorld + normalAt * directionalLightShadows[0].shadowNormalBias, 1.0);
  #endif
`;

/** The mist and the wind, for vertex shaders. */
export const VERTEX_AIR = AIR + WIND;

const vertexShader = (head: string, body: string, shadowed: boolean) => /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
${shadowed ? '#include <shadowmap_pars_vertex>' : ''}
${VERTEX_AIR}
varying vec3 vWorld;
varying vec3 vNormalAt;
${head}
void main() {
  vec3 objectNormal = normal;
  vec3 transformed = position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  mat4 toWorld = modelMatrix;
  #ifdef USE_INSTANCING
    toWorld = modelMatrix * instanceMatrix;
  #endif
  vec4 world = toWorld * vec4(transformed, 1.0);
  vec3 normalAt = normalize(mat3(toWorld) * objectNormal);
  ${body}
  vWorld = world.xyz;
  vNormalAt = normalAt;
  ${shadowed ? SHADOWED : ''}
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/** A lit surface, and the material its shadow is drawn with. */
export function createSurface(air: Air, options: SurfaceOptions): ShaderMaterial {
  const { name, uniforms, vertexHead = '', vertex = '', fragmentHead = '', cut = '' } = options;
  return new ShaderMaterial({
    ...options.parameters,
    name,
    lights: true,
    uniforms: { ...UniformsUtils.clone(UniformsLib.lights), ...air.uniforms, ...uniforms },
    vertexShader: vertexShader(vertexHead, vertex, true),
    fragmentShader: /* glsl */ `
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${AIR}
${LIGHT}
${FOOTING}
${FINISH}
varying vec3 vWorld;
varying vec3 vNormalAt;
${fragmentHead}
void main() {
  ${cut}
  vec3 toEye = normalize(cameraPosition - vWorld);
  vec3 normalAt = normalize(vNormalAt);
  vec3 colour = vec3(0.5);
  vec3 glow = vec3(0.0);
  float thin = 0.0;
  float open = 1.0;
  float alpha = 1.0;
  float sun = getShadowMask();
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    // The map covers what's near (shade.ts), and fades out before its edge.
    vec2 rim = abs(vDirectionalShadowCoord[0].xy / vDirectionalShadowCoord[0].w - 0.5);
    sun = mix(sun, 1.0, smoothstep(0.42, 0.49, max(rim.x, rim.y)));
  #endif
  ${options.fragment}
  colour = lit(colour, normalAt, toEye, vWorld, sun, thin, open) + glow;
  gl_FragColor = finished(inMist(colour, vWorld), alpha);
}
`,
  });
}

/** What draws a surface into the shadow map: it moves the same way, and has the same holes. */
export function createShadow(air: Air, options: SurfaceOptions): ShaderMaterial {
  const { name, uniforms, vertexHead = '', vertex = '', fragmentHead = '', cut = '' } = options;
  return new ShaderMaterial({
    name: `${name} (shadow)`,
    uniforms: { ...air.uniforms, ...uniforms },
    vertexShader: vertexShader(vertexHead, vertex, false),
    fragmentShader: /* glsl */ `
#include <common>
${AIR}
varying vec3 vWorld;
varying vec3 vNormalAt;
${fragmentHead}
void main() {
  ${cut}
  gl_FragColor = vec4(1.0);
}
`,
  });
}
