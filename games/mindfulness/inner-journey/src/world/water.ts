/**
 * The river. Each island's part of it is one strip that follows the river's course, clear at its
 * edges and teal in the middle, and goes on over the rim as a curtain of falling water. It always
 * runs one way: towards the edge of the world.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  Vector4,
  type ShaderMaterial,
} from 'three';
import type { Rock } from '../content/river.ts';
import { createNoise, smoothstep } from '../logic/noise.ts';
import type { Terrain } from '../logic/terrain.ts';
import { createSurface, type Air } from './materials.ts';
import { ink } from './palette.ts';

/** How fast falling water picks up speed. Slower than real: everything here has time. */
const GRAVITY = 5.2;

export interface WaterOptions {
  readonly terrain: Terrain;
  /** Boulders in the stream, which the water breaks on. */
  readonly rocks: readonly Rock[];
  /** Where the curtain ends: the pool below, or somewhere in the clouds. */
  readonly pool: number;
  /** Another part of the river falls into this one, here. */
  readonly landing?: { readonly x: number; readonly z: number; readonly radius: number };
  /** The distance between rows, and how many columns. */
  readonly step: number;
  readonly columns: number;
}

function createWaterGeometry(options: WaterOptions): BufferGeometry | undefined {
  const { terrain, rocks, pool, landing, step, columns } = options;
  const { river, island } = terrain;
  if (!river) return undefined;
  const noise = createNoise(`inner-journey/${island.id}/water`);

  // Each column follows the course until it meets the rim.
  const position: number[] = [];
  /** How long the water has been on its way (seconds), metres across, and its speed. */
  const flow: number[] = [];
  /** Its depth, how much it's stirred, and how far it has fallen (0 to 1). */
  const body: number[] = [];
  const index: number[] = [];

  const speedAt = (half: number) => Math.min(1.05, Math.max(0.32, 2 / half));
  const rows: { along: number; time: number }[] = [];
  let time = 0;
  for (let along = 0; along <= river.length; along += step) {
    rows.push({ along, time });
    time += step / speedAt(river.at(along).half);
  }
  const place = (along: number, side: number) => {
    const at = river.at(along);
    // Wider than the water, so its edge is always where the land comes up through it.
    const across = side * (at.half + 0.9);
    return { at, across, x: at.x - at.dz * across, z: at.z + at.dx * across };
  };
  const stirred = (x: number, z: number, along: number) => {
    let most = 0;
    for (const rock of rocks) {
      const radius = 1.45 * rock.scale;
      const { dx, dz } = river.at(along);
      const [px, pz] = [x - rock.x, z - rock.z];
      const down = px * dx + pz * dz;
      const off = Math.abs(px * dz - pz * dx);
      const around = smoothstep(radius + 0.5, radius, Math.hypot(px, pz));
      // Behind a rock the water stays broken for a while.
      const wake = down > 0 ? smoothstep(radius * 0.9, 0, off) * smoothstep(3.2, 0.2, down) : 0;
      most = Math.max(most, around, wake * 0.75);
    }
    if (landing) {
      const out = Math.hypot(x - landing.x, z - landing.z) / landing.radius;
      most = Math.max(most, smoothstep(1, 0.25, out));
    }
    return most;
  };

  // The rows of the curtain, by how long the water has been falling.
  const lip = river.at(river.length).level;
  const drop = Math.max(0.1, lip - pool);
  const falling = Math.sqrt((2 * drop) / GRAVITY);
  const falls = Math.max(6, Math.ceil(drop / 0.7));
  // Over the clouds it comes apart until nothing is left. Into a pool, it arrives.
  const gone = drop > 12 ? 1 : 0.5;

  const height = rows.length + falls;
  for (let c = 0; c <= columns; c += 1) {
    const side = (c / columns) * 2 - 1;
    // Where this column leaves the island.
    let end = river.length;
    for (const { along } of rows) {
      const { x, z } = place(along, side);
      if (along > river.length * 0.5 && terrain.rim(x, z) < 0.05) {
        end = along;
        break;
      }
    }
    for (const [r, row] of rows.entries()) {
      // The last rows crowd up to the rim instead of going past it.
      const along = Math.min(row.along, end - (rows.length - 1 - r) * 0.02);
      const { at, across, x, z } = place(along, side);
      const { depth } = terrain.at(x, z);
      const brink = smoothstep(end - 1.8, end, along);
      const speed = speedAt(at.half);
      position.push(x, at.level - 0.04 * brink * brink, z);
      flow.push(row.time - (row.along - along) / speed, across, speed + brink * 0.6);
      body.push(depth, Math.max(stirred(x, z, along), 0.45 * brink * brink), 0);
    }
    const { at, across, x, z } = place(end, side);
    const { depth } = terrain.at(x, z);
    const start = flow[flow.length - 3]!;
    const throwOut = 1.15 + 0.5 * noise(c * 0.6, 3);
    for (let f = 1; f <= falls; f += 1) {
      const part = f / falls;
      const seconds = falling * part;
      const fallen = 0.5 * GRAVITY * seconds * seconds;
      position.push(
        x + at.dx * throwOut * seconds,
        at.level - 0.04 - fallen,
        z + at.dz * throwOut * seconds,
      );
      flow.push(start + seconds, across, 1.6);
      body.push(depth, 1, part * gone);
    }
  }
  for (let c = 0; c < columns; c += 1) {
    for (let r = 0; r < height - 1; r += 1) {
      const a = c * height + r;
      const b = a + height;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('aFlow', new BufferAttribute(new Float32Array(flow), 3));
  geometry.setAttribute('aBody', new BufferAttribute(new Float32Array(body), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createWaterMaterial(air: Air): ShaderMaterial {
  return createSurface(air, {
    name: 'water',
    uniforms: {
      uDeepWater: { value: ink('teal', 'river', 0.22) },
      uShallowWater: { value: ink('river', 'mist', 0.38) },
      uFoam: { value: ink('mist', 'gold', 0.06) },
      uSkyHigh: { value: ink('river', 'mist', 0.42) },
      uShade: { value: ink('teal', 'moss', 0.4) },
      /** Where someone wades, and how much. */
      uWade: { value: new Vector4(0, -100, 0, 0) },
    },
    parameters: { transparent: true, depthWrite: false, side: DoubleSide },
    vertexHead: /* glsl */ `
attribute vec3 aFlow;
attribute vec3 aBody;
varying vec3 vFlow;
varying vec3 vBody;
`,
    vertex: /* glsl */ `
  vFlow = aFlow;
  vBody = aBody;
`,
    fragmentHead: /* glsl */ `
uniform vec3 uDeepWater;
uniform vec3 uShallowWater;
uniform vec3 uFoam;
uniform vec3 uSkyHigh;
uniform vec3 uShade;
uniform vec4 uWade;
varying vec3 vFlow;
varying vec3 vBody;
`,
    fragment: /* glsl */ `
  float depth = vBody.x;
  float stir = vBody.y;
  float fallen = vBody.z;
  // The pattern goes with the water; the ripples wander over it.
  vec2 stream = vec2(vFlow.y, (vFlow.x - uTime) * 1.1);
  vec4 swell = texture2D(uRipples, vWorld.xz * 0.075 + uTime * vec2(0.006, 0.011));
  vec4 small = texture2D(uRipples, stream * vec2(0.21, 0.13));
  vec4 streaks = texture2D(uNoise, stream * vec2(0.34, 0.075));

  if (fallen > 0.0) {
    // The curtain: long threads of white, thinner as it falls, gone before anyone sees an end.
    float threads = texture2D(uNoise, vec2(vFlow.y * 0.31, (vFlow.x - uTime) * 0.34)).r * 0.62
      + texture2D(uNoise, vec2(vFlow.y * 0.93, (vFlow.x - uTime) * 0.5)).g * 0.38;
    float body = smoothstep(0.3 + 0.24 * fallen, 0.66 + 0.1 * fallen, threads + 0.12 * (1.0 - fallen));
    // It bends over the edge like glass, and only then breaks.
    float breaks = smoothstep(0.0, 0.07, fallen);
    body *= mix(0.3, 1.0, breaks);
    colour = mix(uShallowWater * 0.95, uFoam, 0.35 * breaks + 0.65 * body);
    normalAt = normalize(vec3(normalAt.x, 0.35, normalAt.z));
    thin = 0.7;
    alpha = (mix(0.7, 0.35, breaks) + mix(0.3, 0.65, breaks) * body) * smoothstep(-0.12, 0.05, depth) * (1.0 - smoothstep(0.55, 1.0, fallen));
  } else {
    vec2 lean = (swell.rg - 0.5) * 0.34 + (small.rg - 0.5) * (0.22 + 0.5 * stir) * (0.45 + 0.7 * vFlow.z);

    // Rings around someone wading.
    float out_ = distance(vWorld.xz, uWade.xz);
    float rings = 0.0;
    if (uWade.w > 0.001 && out_ < 3.0) {
      rings = sin(out_ * 11.0 - uTime * 6.0) * exp(-out_ * 0.95) * uWade.w;
      lean += normalize(vWorld.xz - uWade.xz + 0.001) * rings * 0.4;
    }
    normalAt = normalize(vec3(lean.x, 1.0, lean.y));

    float thick = 1.0 - exp(-max(depth, 0.0) * 1.9);
    colour = mix(uShallowWater, uDeepWater, smoothstep(0.1, 0.95, thick + 0.18 * (swell.b - 0.5)));
    alpha = 0.16 + 0.8 * smoothstep(0.0, 0.85, thick);

    // The sky on the surface, and near the horizon the dark of the land.
    float facing = max(dot(normalAt, toEye), 0.0);
    float mirror = 0.04 + 0.96 * pow(1.0 - facing, 4.2);
    vec3 bounced = reflect(-toEye, normalAt);
    bounced.y = abs(bounced.y);
    vec3 above = mix(horizon(bounced), uSkyHigh, smoothstep(0.02, 0.5, bounced.y));
    float land = smoothstep(0.24, 0.1, bounced.y + 0.12 * (streaks.g - 0.5));
    above = mix(above, uShade * 0.8, 0.42 * land);
    float lightOnIt = 0.62 + 0.38 * sun;
    float glint = pow(max(dot(bounced, uSun), 0.0), 220.0) * sun;
    #ifdef SPARKLES
      glint *= 1.0 + 5.0 * smoothstep(0.72, 0.9, small.b) * smoothstep(0.5, 0.75, streaks.r);
    #endif
    glow = above * mirror * lightOnIt + uSunLight * glint * 0.9;
    colour *= 1.0 - mirror * 0.8;
    alpha = max(alpha, mirror);

    // Light on the bottom, where it's shallow: a net of bright lines that never holds still.
    float net = max(
      0.0,
      1.0 - 5.0 * abs(texture2D(uRipples, vWorld.xz * 0.17 + uTime * vec2(0.012, 0.02)).b
        - texture2D(uRipples, vWorld.xz * 0.14 - uTime * vec2(0.017, 0.006)).b)
    );
    float bottom = smoothstep(0.03, 0.14, depth) * smoothstep(0.95, 0.2, depth);
    glow += uSunLight * net * net * bottom * sun * 0.16 * (1.0 - mirror);

    // Foam: a bright line where water meets land, lines coming in to it, and all that's stirred.
    float lace = 1.0 - smoothstep(0.03, 0.34, mix(small.a, texture2D(uRipples, stream * vec2(0.4, 0.27)).a, 0.5));
    float shoreline = smoothstep(0.075, 0.018, depth + 0.035 * (swell.b - 0.5));
    float incoming = smoothstep(0.55, 0.95, sin(depth * 46.0 + uTime * 0.9 + 5.0 * swell.b))
      * smoothstep(0.24, 0.05, depth) * 0.5;
    float broken = stir * (0.35 + 0.65 * streaks.r);
    float foam = max(max(shoreline * (0.55 + 0.45 * lace), incoming * lace), smoothstep(0.24, 0.62, broken * (0.5 + 0.9 * lace)));
    foam = max(foam, smoothstep(0.28, 0.62, rings) * 0.55);
    foam = max(foam, 0.42 * lace * smoothstep(0.62, 0.85, streaks.r) * smoothstep(0.25, 0.8, vFlow.z));
    foam = clamp(foam, 0.0, 1.0);
    colour = mix(colour, uFoam * 0.92, foam);
    glow *= 1.0 - 0.8 * foam;
    alpha = max(alpha, foam * 0.94) * smoothstep(-0.03, 0.012, depth);
  }
`,
  });
}

export function createWater(material: ShaderMaterial, options: WaterOptions): Mesh | undefined {
  const geometry = createWaterGeometry(options);
  if (!geometry) return undefined;
  const mesh = new Mesh(geometry, material);
  mesh.name = `water ${options.terrain.island.id}`;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}
