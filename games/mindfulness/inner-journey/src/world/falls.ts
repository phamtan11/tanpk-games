/**
 * The great waterfall at the end of the river: the landmark that every view upstream leans on.
 * A horseshoe of rock taller than anything else, open to the south, with one broad fall in the
 * middle and a thin one on each side.
 */
import { BufferAttribute, BufferGeometry, Group, Mesh, type ShaderMaterial } from 'three';
import { GREAT_FALLS, type TreeKind } from '../content/river.ts';
import { createNoise, layered, smoothstep } from '../logic/noise.ts';
import type { Standing } from './plants.ts';

const { x: X, z: Z, foot: FOOT, top: TOP, half: HALF } = GREAT_FALLS;
/** The horseshoe's middle, its inner radius, and how far it reaches round on each side. */
const RADIUS = 21;
const CENTRE = { x: X, z: Z + RADIUS - 3 };
const REACH = 2.05;
const STEPS = 88;

const noise = createNoise('inner-journey/great-falls');
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How high the rock stands at an angle from the middle: broken into shoulders, lower at the ends. */
function crest(angle: number): number {
  const side = Math.abs(angle) / REACH;
  const shoulders = Math.round(5 * layered(noise, angle * 2.4 + 20, 3, 2)) * 2.2 - 5;
  const height =
    mix(TOP + 3, FOOT + 9, smoothstep(0.16, 1, side)) + shoulders * smoothstep(0.1, 0.4, side);
  // The water has cut its way down in the middle.
  const across = Math.abs(angle) * RADIUS;
  return mix(TOP - 1.6, height, smoothstep(HALF - 0.6, HALF + 1.6, across));
}

const onArc = (angle: number, radius: number) => ({
  x: CENTRE.x + Math.sin(angle) * radius,
  z: CENTRE.z - Math.cos(angle) * radius,
});

/** The rock's cross-section, from the foot of the inside over the top to the foot of the outside. */
const PROFILE = [
  ...[-30, -16, -6, 4].map((y) => ({ y, up: 0, out: Math.max(0, -y) * 0.22 })),
  ...[0.12, 0.26, 0.4, 0.54, 0.68, 0.8, 0.9, 0.97, 1].map((up) => ({
    y: FOOT - 1,
    up,
    out: 0.6 + 2.6 * up,
  })),
  { y: FOOT - 1, up: 1.005, out: 6 },
  { y: FOOT - 1, up: 0.985, out: 10 },
  { y: FOOT - 1, up: 0.9, out: 13 },
  { y: FOOT - 1, up: 0.6, out: 14 },
  { y: FOOT - 1, up: 0.2, out: 13 },
  { y: -4, up: 0, out: 11 },
  { y: -18, up: 0, out: 8 },
  { y: -30, up: 0, out: 6 },
];

function createCliff(): BufferGeometry {
  const rows = PROFILE.length;
  const position = new Float32Array((STEPS + 1) * rows * 3);
  const ground = new Uint8Array((STEPS + 1) * rows * 4);
  const index: number[] = [];
  for (let s = 0; s <= STEPS; s += 1) {
    const angle = mix(-REACH, REACH, s / STEPS);
    const top = crest(angle);
    // The ends come down to a point.
    const end = smoothstep(1, 0.86, Math.abs(angle) / REACH);
    PROFILE.forEach(({ y, up, out }, r) => {
      const height = up > 0 ? mix(y, top, up) : y;
      const broken = up > 0 && up < 1 ? 1 : 0.4;
      const rough = 5.2 * (layered(noise, angle * 7, height * 0.11 + 50, 3) - 0.5) * broken;
      const steps = 1.6 * (noise(angle * 4, Math.round(height / 5.5) * 3.3) - 0.5) * broken;
      const middle = RADIUS + 5;
      const radius = mix(middle, RADIUS + out + rough + steps, end);
      const place = onArc(angle, radius);
      const n = s * rows + r;
      position.set([place.x, mix(FOOT, height, Math.max(end, 0.25)), place.z], n * 3);
      ground.set([0, 0, 255, 255 * mix(0.62, 1, Math.max(0, up))], n * 4);
      if (s < STEPS && r < rows - 1) {
        const [a, b, c, d] = [n, n + 1, n + rows, n + rows + 1];
        if ((s + r) % 2) index.push(a, b, c, b, d, c);
        else index.push(a, b, d, a, d, c);
      }
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('aGround', new BufferAttribute(ground, 4, true));
  geometry.setAttribute(
    'aAbove',
    new BufferAttribute(new Float32Array(ground.length / 4).fill(8), 1),
  );
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** One fall: from the crest at an angle down to the pool, as wide as `half` on each side. */
function curtain(angle: number, half: number, top: number): BufferGeometry {
  const [columns, rows] = [14, 18];
  const position: number[] = [];
  const flow: number[] = [];
  const body: number[] = [];
  const index: number[] = [];
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  for (let c = 0; c <= columns; c += 1) {
    const side = (c / columns) * 2 - 1;
    const edge = layered(noise, side * 3 + angle * 9, 7, 2) - 0.5;
    for (let r = 0; r <= rows; r += 1) {
      const t = r / rows;
      const y = mix(top + 0.4, FOOT - 0.6, t ** 1.35);
      // It leaves the edge, spreads a little, and breaks into threads at its sides.
      const across = side * half * (1 + 0.16 * t);
      const out = RADIUS + 2.6 - 3.4 * Math.sqrt(t) + 0.8 * edge;
      const place = onArc(angle, out);
      position.push(place.x + cos * across, y, place.z + sin * across);
      flow.push(3.4 * Math.sqrt(t) + 0.7 * edge, across * 0.42 + angle * 20, 1.6);
      // Never quite fallen, for the water's shader: this one reaches its pool.
      body.push(0.4 * smoothstep(1, 0.72, Math.abs(side) + 0.5 * edge), 1, 0.02 + 0.42 * t);
    }
  }
  for (let c = 0; c < columns; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const a = c * (rows + 1) + r;
      const b = a + rows + 1;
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

export interface Falls {
  readonly group: Group;
  /** The trees that stand on the rock. */
  readonly trees: readonly (Standing & { readonly kind: TreeKind })[];
  dispose(): void;
}

export function createFalls(ground: ShaderMaterial, water: ShaderMaterial): Falls {
  const group = new Group();
  group.name = 'great falls';
  const cliff = new Mesh(createCliff(), ground);
  const meshes = [cliff];
  for (const { angle, half } of [
    { angle: 0, half: HALF },
    { angle: -0.98, half: 1.3 },
    { angle: 0.82, half: 1.8 },
  ]) {
    const fall = new Mesh(curtain(angle, half, crest(angle)), water);
    fall.renderOrder = 1;
    meshes.push(fall);
  }
  group.add(...meshes);

  const trees: (Standing & { kind: TreeKind })[] = [];
  const kinds: readonly TreeKind[] = ['pine', 'round', 'pine', 'tall', 'young'];
  for (let i = 0; i < 30; i += 1) {
    const angle = mix(-0.92, 0.92, (i + 0.7 * noise(i * 3.3, 1)) / 30) * REACH;
    if (Math.abs(angle) * RADIUS < HALF + 2.4) continue;
    const place = onArc(angle, RADIUS + 5 + 5 * noise(i * 1.7, 9));
    trees.push({
      ...place,
      kind: kinds[i % kinds.length] as TreeKind,
      y: crest(angle) - 0.8,
      scale: 0.85 + 0.6 * noise(i * 2.9, 4),
      turn: i * 2.4,
    });
  }
  return {
    group,
    trees,
    dispose() {
      for (const mesh of meshes) mesh.geometry.dispose();
    },
  };
}
