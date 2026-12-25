/**
 * The islands: the land on top, and the rock under it that tapers off into the clouds. The land
 * is the one the Wanderer walks on (logic/terrain.ts), as triangles between the places surveyed.
 */
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  Sphere,
  Vector3,
  type ShaderMaterial,
} from 'three';
import { createNoise, layered } from '../logic/noise.ts';
import type { Survey } from '../logic/survey.ts';
import { createSurface, type Air } from './materials.ts';
import { ink } from './palette.ts';

/** The rock's rows, from the edge down: how far down, and how much narrower. */
const ROWS = [
  { down: 0.5, in: -0.012 },
  { down: 1.6, in: 0.01 },
  { down: 3.4, in: 0.07 },
  { down: 6, in: 0.17 },
  { down: 9.5, in: 0.31 },
  { down: 14, in: 0.5 },
  { down: 19.5, in: 0.72 },
  { down: 26, in: 0.95 },
];

/** Into how many slices the land close by is cut, like a cake, so that only those in view are drawn. */
const SLICES = 8;

/** The land, in one piece or in slices, and the rock. */
function createIslandGeometry(survey: Survey, slices: number): BufferGeometry[] {
  const { terrain, detail, reach, index: place } = survey;
  const { around, rings } = detail;
  const { centre, id } = terrain.island;
  const noise = createNoise(`inner-journey/${id}/rock`);
  const half = around / 2;
  const count = survey.count + around + ROWS.length * half;
  const position = new Float32Array(count * 3);
  /** Path, sand, rock, and how open to the sky. */
  const ground = new Uint8Array(count * 4);
  /** The height above the water nearby, for wet sand and the light on the river's bed. */
  const above = new Float32Array(count).fill(8);
  const land = Array.from({ length: slices }, (): number[] => []);
  const index: number[] = [];
  position.set(survey.position);
  for (let n = 0; n < survey.count; n += 1) {
    ground.set([255 * survey.path[n]!, 255 * survey.sand[n]!, 0, 255], n * 4);
    above[n] = Math.max(-3, Math.min(8, -survey.depth[n]!));
  }
  let at = survey.count;
  /** A corner of the rock. */
  const put = (x: number, y: number, z: number, open: number) => {
    position.set([x, y, z], at * 3);
    ground.set([0, 0, 255, 255 * open], at * 4);
    at += 1;
  };

  for (let i = 0; i < around; i += 1) {
    const next = (i + 1) % around;
    const slice = land[Math.floor((i / around) * slices)] as number[];
    slice.push(0, place(1, next), place(1, i));
    for (let ring = 1; ring < rings; ring += 1) {
      const [a, b] = [place(ring, i), place(ring, next)];
      const [c, d] = [place(ring + 1, i), place(ring + 1, next)];
      // Alternate the diagonal, so the triangles don't all lean one way.
      if ((ring + i) % 2) slice.push(a, b, c, b, d, c);
      else slice.push(a, d, c, a, b, d);
    }
  }

  // The rock starts from the same edge, with corners of its own, so its light doesn't bleed.
  const top = at;
  for (let i = 0; i < around; i += 1) {
    const from = place(rings, i) * 3;
    put(position[from]!, position[from + 1]!, position[from + 2]!, 1);
  }
  const rows: number[] = [];
  ROWS.forEach((row, r) => {
    rows.push(at);
    for (let i = 0; i < half; i += 1) {
      // Uneven columns make the facets look broken, not built.
      const jitter = (noise(i * 0.9, r * 7.7) - 0.5) * 0.9 + (r % 2 ? 0.5 : 0);
      const step = (i + jitter * Math.min(1, r)) / half;
      const angle = step * 2 * Math.PI;
      const edge = reach[(Math.round(step * around) + around) % around]!;
      const bulge = 2.6 * (layered(noise, angle * 5 + 30, row.down * 0.21, 3) - 0.5);
      const out = edge * (1 - row.in) + bulge * Math.min(1, row.down / 3);
      const x = centre.x + Math.cos(angle) * out;
      const z = centre.z + Math.sin(angle) * out;
      const drop = row.down * (0.85 + 0.3 * noise(angle * 3, row.down));
      const y = position[place(rings, i * 2) * 3 + 1]! - drop;
      put(x, y, z, Math.max(0.45, 1 - row.down * 0.05));
    }
  });
  for (let i = 0; i < half; i += 1) {
    const next = (i + 1) % half;
    const [a, b, c] = [top + 2 * i, top + 2 * i + 1, top + ((2 * i + 2) % around)];
    const [d, e] = [rows[0]! + i, rows[0]! + next];
    index.push(a, b, d, b, e, d, b, c, e);
    for (let r = 0; r < rows.length - 1; r += 1) {
      const [f, g] = [rows[r]! + i, rows[r]! + next];
      const [h, k] = [rows[r + 1]! + i, rows[r + 1]! + next];
      if (r % 2) index.push(f, g, h, g, k, h);
      else index.push(f, k, h, f, g, k);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('aGround', new BufferAttribute(ground, 4, true));
  geometry.setAttribute('aAbove', new BufferAttribute(above, 1));
  // The light runs on from one slice to the next.
  geometry.setIndex([...land.flat(), ...index]);
  geometry.computeVertexNormals();
  if (slices === 1) return [withBall(geometry)];
  const corner = new Vector3();
  return [...land, index].map((part) => {
    const slice = new BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      slice.setAttribute(name, attribute);
    }
    slice.setIndex(part);
    // Around its own corners only: the attributes hold all of them.
    const box = new Box3();
    for (const n of part) box.expandByPoint(corner.fromArray(position, n * 3));
    slice.boundingSphere = box.getBoundingSphere(new Sphere());
    return slice;
  });
}

const withBall = (geometry: BufferGeometry) => {
  geometry.computeBoundingSphere();
  return geometry;
};

/** The colour of the meadow at a place. The grass takes it too, so blades grow out of the ground. */
export const MEADOW = /* glsl */ `
uniform vec3 uMossDeep;
uniform vec3 uMossPale;
uniform vec3 uMossWarm;
vec3 meadow(vec2 at) {
  vec4 broad = texture2D(uNoise, at * 0.019);
  vec3 moss = mix(uMossDeep, uMossPale, smoothstep(0.25, 0.8, broad.r));
  return mix(moss, uMossWarm, 0.75 * smoothstep(0.52, 0.86, broad.a));
}
`;

export const meadowUniforms = {
  uMossDeep: { value: ink('moss', 'teal', 0.42) },
  uMossPale: { value: ink('moss', 'gold', 0.16) },
  uMossWarm: { value: ink('moss', 'gold', 0.55) },
};

/** The colour of rock, for cliffs and boulders alike: level layers, chips, and moss on what faces up. */
export const ROCK = /* glsl */ `
${MEADOW}
uniform vec3 uRock;
uniform vec3 uRockDark;
uniform vec3 uRockPale;
vec3 rockAt(vec3 world, vec3 normal, float ragged, float mossy) {
  float layers = texture2D(uNoise, vec2(dot(world.xz, vec2(0.02, 0.016)), world.y * 0.09)).r;
  vec2 face = abs(normal.x) > abs(normal.z) ? world.zy : world.xy;
  vec4 chips = texture2D(uNoise, face * vec2(0.13, 0.19));
  vec3 rock = mix(uRockDark, uRock, smoothstep(0.2, 0.8, layers + ragged * 0.35));
  rock = mix(rock, uRockPale, 0.5 * smoothstep(0.55, 0.85, chips.a));
  rock *= 0.8 + 0.34 * chips.g;
  float settled = smoothstep(0.42, 0.78, normal.y + ragged * 0.55) * mossy;
  return mix(rock, meadow(world.xz) * (0.62 + 0.3 * chips.g), settled);
}
`;

export const rockUniforms = {
  ...meadowUniforms,
  uRock: { value: ink('earth', 'mist', 0.42) },
  uRockDark: { value: ink('earth', 'teal', 0.55) },
  uRockPale: { value: ink('mist', 'earth', 0.34) },
};

export function createGroundMaterial(air: Air): ShaderMaterial {
  return createSurface(air, {
    name: 'ground',
    uniforms: {
      ...rockUniforms,
      uSand: { value: ink('gold', 'mist', 0.62) },
      uSandDark: { value: ink('earth', 'gold', 0.45) },
      uEarth: { value: ink('earth', 'river', 0.14).lerp(ink('mist'), 0.2) },
      uEarthDark: { value: ink('earth', 'moss', 0.42).lerp(ink('night'), 0.28) },
      uDeep: { value: ink('teal', 'river', 0.35) },
    },
    vertexHead: /* glsl */ `
attribute vec4 aGround;
attribute float aAbove;
varying vec4 vGround;
varying float vAbove;
`,
    vertex: /* glsl */ `
  vGround = aGround;
  vAbove = aAbove;
`,
    fragmentHead: /* glsl */ `
${ROCK}
uniform vec3 uSand;
uniform vec3 uSandDark;
uniform vec3 uEarth;
uniform vec3 uEarthDark;
uniform vec3 uDeep;
varying vec4 vGround;
varying float vAbove;
`,
    fragment: /* glsl */ `
  vec2 at = vWorld.xz;
  vec4 patches = texture2D(uNoise, at * 0.047);
  vec4 fine = texture2D(uNoise, at * 0.21);
  float ragged = fine.r - 0.5;

  // Close to the camera, the ground has a grain of its own.
  float close = smoothstep(18.0, 4.0, distance(cameraPosition, vWorld));
  vec4 grit = texture2D(uNoise, at * vec2(1.35, 1.6));

  // Between the blades it's dark, like the foot of every blade (meadow.ts).
  colour = meadow(at) * (0.52 + 0.2 * fine.g) * mix(1.0, 0.72 + 0.56 * grit.g, close);

  // The path: trodden earth, worn paler along its middle.
  float trodden = smoothstep(0.3, 0.75, vGround.x + ragged * 0.7);
  vec3 earth = mix(uEarthDark, uEarth, smoothstep(0.2, 0.75, patches.g * 0.45 + fine.r * 0.6));
  earth = mix(earth, uSandDark, 0.2 * smoothstep(0.6, 1.0, vGround.x + ragged * 0.3));
  earth *= mix(1.0, 0.84 + 0.3 * grit.g, close);
  colour = mix(colour, earth, trodden * 0.92);

  // Sand, in long low ripples. Where the water has been, it's dark.
  float sandy = smoothstep(0.34, 0.62, vGround.y + ragged * 0.4);
  float ripple = 0.5 + 0.5 * sin(dot(at, vec2(3.1, 7.4)) + 9.0 * patches.r + 3.0 * fine.a);
  vec3 sand = mix(uSandDark, uSand, 0.52 + 0.3 * patches.a + 0.12 * ripple + 0.2 * ragged);
  sand *= mix(1.0, 0.88 + 0.22 * grit.g - 0.2 * smoothstep(0.15, 0.04, grit.b) * smoothstep(0.5, 0.66, fine.g), close);
  colour = mix(colour, sand, sandy);
  float wet = 1.0 - smoothstep(0.015, 0.13, vAbove + ragged * 0.05);
  colour *= mix(1.0, 0.6, wet);

  // Rock, broken into facets.
  vec3 facet = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float steep = smoothstep(0.8, 0.62, normalAt.y) * (1.0 - sandy) * step(0.0, vAbove);
  float rocky = max(vGround.z, steep);
  normalAt = normalize(mix(normalAt, facet, 0.85 * vGround.z));
  colour = mix(colour, rockAt(vWorld, normalAt, ragged, 1.0), rocky);

  // Under water, light dances on the bed and dies away with the depth.
  if (vAbove < 0.05) {
    float below = clamp(-vAbove, 0.0, 3.0);
    vec2 drift = vec2(0.02, 0.05) * uTime;
    vec2 bent = at + 0.8 * (fine.ra - 0.5);
    float one = texture2D(uRipples, bent * 0.17 + drift).a;
    float two = texture2D(uRipples, bent.yx * 0.24 - drift).a;
    // Bright where the two patterns meet: lines that wander, open and close.
    float dance = smoothstep(0.13, 0.0, abs(one - two)) * (0.3 + 0.7 * smoothstep(0.35, 0.7, patches.a));
    colour += uSunLight * 0.075 * dance * sun * smoothstep(0.02, 0.2, below) * exp(-below * 1.6);
    colour = mix(colour, uDeep * 0.5, 1.0 - exp(-below * 0.9));
  }
  open = vGround.w * underfoot(vWorld);
  sun *= simpleShade(vWorld);
`,
  });
}

/** An island. `near` is for one that's walked on, rather than seen from afar. */
export function createIsland(survey: Survey, material: ShaderMaterial, near: boolean): Mesh[] {
  return createIslandGeometry(survey, near ? SLICES : 1).map((geometry) => {
    const mesh = new Mesh(geometry, material);
    mesh.name = `island-${survey.terrain.island.id}`;
    mesh.receiveShadow = true;
    return mesh;
  });
}
