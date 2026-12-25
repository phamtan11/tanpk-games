/**
 * The sky, and the sea of cloud a long way under the islands: a sphere around the camera, coloured
 * by the direction it's looked at. It's drawn after everything solid, so what's hidden costs
 * nothing. Its edge has the colour of the mist, so far islands melt into it.
 */
import { BackSide, Mesh, ShaderMaterial, SphereGeometry, type PerspectiveCamera } from 'three';
import { FRAGMENT_AIR, type Air } from './materials.ts';
import { ink } from './palette.ts';

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  // As far away as anything can be.
  gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww;
}
`;

const FRAGMENT = /* glsl */ `
${FRAGMENT_AIR}
uniform vec3 uZenith;
uniform vec3 uMiddle;
uniform vec3 uCloud;
uniform vec3 uCloudShade;
varying vec3 vDirection;

/** The sea of cloud lies this high. */
const float SEA = -27.0;

float billows(vec2 at) {
  return texture2D(uNoise, at).r * 0.68 + texture2D(uNoise, at * 2.7 + 0.31).a * 0.32;
}

/**
 * The same all the way round: across, every layer repeats a whole number of times. The blur is
 * given, because where the circle closes the browser would guess it wrong, and draw a line.
 */
float bank(vec2 at) {
  return textureLod(uNoise, at * vec2(2.0, 1.0), 0.0).r * 0.64
    + textureLod(uNoise, at * vec2(6.0, 2.7) + 0.31, 0.0).a * 0.28
    + textureLod(uNoise, at * vec2(12.0, 4.6) + 0.13, 0.0).g * 0.2;
}

void main() {
  vec3 direction = normalize(vDirection);
  float up = direction.y;
  float towards = max(dot(direction, uSun), 0.0);
  vec3 edge = horizon(direction);
  vec3 warm = mix(uCloud, uMistSun * 1.12, 0.25 + 0.75 * towards * towards);
  vec3 colour;

  if (up > 0.0) {
    colour = mix(edge, uMiddle, smoothstep(0.0, 0.36, up));
    colour = mix(colour, uZenith, smoothstep(0.24, 0.95, up));

    // Thin cloud, high up, drawn out by the wind.
    vec2 ceiling = direction.xz / (up + 0.14);
    vec2 at = vec2(ceiling.x * 0.052 + ceiling.y * 0.03, ceiling.y * 0.15) + vec2(0.0016, 0.0007) * uTime;
    float veil = smoothstep(0.45, 0.85, billows(at)) * smoothstep(0.05, 0.28, up);
    colour = mix(colour, warm, veil * 0.62);

    // Banks of cloud standing far away, with the light on the side of the sun. They never reach high.
    if (up < 0.45) {
      float bearing = atan(direction.x, -direction.z) * 0.15915494;
      vec2 place = vec2(bearing + uTime * 0.0003, up * 0.95);
      float shape = bank(place);
      float body = smoothstep(0.6, 0.72, shape - 1.35 * max(up - 0.05, 0.0));
      float light = smoothstep(-0.05, 0.12, shape - bank(place + vec2(0.011, 0.03)));
      vec3 puff = mix(mix(uCloudShade, edge, 0.45), warm, 0.35 + 0.65 * light);
      colour = mix(colour, mix(edge, puff, smoothstep(0.0, 0.14, up)), body * 0.85);
    }
  } else {
    // The sea is a real floor, so it slides by as the camera moves.
    float far = (cameraPosition.y - SEA) / max(-up, 0.0005);
    vec3 world = cameraPosition + direction * far;
    vec2 at = world.xz * 0.0052 + vec2(0.0021, 0.0009) * uTime;
    float top = billows(at);
    float light = smoothstep(-0.03, 0.055, top - billows(at + uSun.xz * 0.011));
    vec3 sea = mix(uCloudShade, warm, 0.2 + 0.55 * light + 0.35 * smoothstep(0.35, 0.75, top));
    // The mist over the sea is thin: only its far side disappears.
    colour = mix(edge, sea, exp(-far * 0.0042));
  }

  // The sun itself: no disc, only light, and warmth far around it.
  colour += uSunLight * (0.05 * pow(towards, 6.0) + 0.1 * pow(towards, 40.0) + 0.5 * pow(towards, 700.0));
  gl_FragColor = finished(colour, 1.0);
}
`;

export interface Sky {
  readonly mesh: Mesh;
  dispose(): void;
}

export function createSky(air: Air): Sky {
  const material = new ShaderMaterial({
    name: 'sky',
    uniforms: {
      ...air.uniforms,
      uZenith: { value: ink('river', 'teal', 0.3) },
      uMiddle: { value: ink('river', 'mist', 0.42) },
      uCloud: { value: ink('mist', 'gold', 0.08) },
      uCloudShade: { value: ink('river', 'lavender', 0.24).lerp(ink('mist'), 0.42) },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: BackSide,
    depthWrite: false,
  });
  const mesh = new Mesh(new SphereGeometry(1, 48, 24), material);
  mesh.name = 'sky';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  // Always around the camera, wherever it goes, so the sky has no distance.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.matrixWorld.copyPosition((camera as PerspectiveCamera).matrixWorld);
  };
  return {
    mesh,
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
