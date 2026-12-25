/**
 * Two small textures of noise, made when the world starts. Everything that should look uneven
 * reads them: moss, sand, bark, gusts of wind, ripples, foam and cloud. They repeat without a
 * seam, so one texture covers the whole river.
 */
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  RepeatWrapping,
  UnsignedByteType,
} from 'three';
import { createRng } from '../logic/noise.ts';

const SIZE = 256;

type Field = Float32Array;

/** A grid of random values that wraps around, read smoothly. */
function lattice(cells: number, seed: string): (u: number, v: number) => number {
  const rng = createRng(`inner-journey/${seed}/${cells}`);
  const values = Float32Array.from({ length: cells * cells }, () => rng.next());
  const value = (x: number, y: number) => values[(y % cells) * cells + (x % cells)] as number;
  return (u, v) => {
    const x = u * cells;
    const y = v * cells;
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const fx = (x - left) ** 2 * (3 - 2 * (x - left));
    const fy = (y - top) ** 2 * (3 - 2 * (y - top));
    const above = value(left, top) + (value(left + 1, top) - value(left, top)) * fx;
    const below = value(left, top + 1) + (value(left + 1, top + 1) - value(left, top + 1)) * fx;
    return above + (below - above) * fy;
  };
}

/** Stretches a field to fill 0 to 1. */
function filled(field: Field): Field {
  let low = Infinity;
  let high = -Infinity;
  for (const value of field) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return field.map((value) => (value - low) / (high - low || 1));
}

/** Layers of noise, from `cells` bumps across to `cells * 2 ** (layers - 1)`. */
function cloudy(cells: number, layers: number, seed: string): Field {
  const field = new Float32Array(SIZE * SIZE);
  for (let layer = 0; layer < layers; layer += 1) {
    const read = lattice(cells * 2 ** layer, seed);
    const weight = 0.5 ** layer;
    for (let i = 0; i < field.length; i += 1) {
      field[i]! += weight * read((i % SIZE) / SIZE, Math.floor(i / SIZE) / SIZE);
    }
  }
  return filled(field);
}

/** Cells like cracked mud or foam: the distance to the nearest of many points, and to the border. */
function cells(count: number, seed: string): { near: Field; border: Field } {
  const rng = createRng(`inner-journey/${seed}`);
  const points = Array.from({ length: count * count }, () => [rng.next(), rng.next()] as const);
  const near = new Float32Array(SIZE * SIZE);
  const border = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < near.length; i += 1) {
    const x = ((i % SIZE) / SIZE) * count;
    const y = (Math.floor(i / SIZE) / SIZE) * count;
    const [cx, cy] = [Math.floor(x), Math.floor(y)];
    let first = 9;
    let second = 9;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const column = (cx + dx + count) % count;
        const row = (cy + dy + count) % count;
        const [px, py] = points[row * count + column]!;
        const distance = Math.hypot(cx + dx + px - x, cy + dy + py - y);
        if (distance < first) [first, second] = [distance, first];
        else if (distance < second) second = distance;
      }
    }
    near[i] = first;
    border[i] = second - first;
  }
  return { near: filled(near), border: filled(border) };
}

function pack(red: Field, green: Field, blue: Field, alpha: Field): DataTexture {
  const data = new Uint8Array(SIZE * SIZE * 4);
  [red, green, blue, alpha].forEach((field, channel) => {
    for (let i = 0; i < field.length; i += 1) data[i * 4 + channel] = 255 * (field[i] as number);
  });
  const texture = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export interface Textures {
  /** Red: broad patches. Green: fine ones. Blue: cells. Alpha: broad again, but different. */
  readonly noise: DataTexture;
  /** Ripples: red and green lean, blue rises. Alpha: the borders between cells, as foam has. */
  readonly ripples: DataTexture;
  /** What a shader reads from the noise's red, without its smaller sizes. */
  broad(u: number, v: number): number;
  dispose(): void;
}

export function createTextures(): Textures {
  const { near, border } = cells(9, 'cells');
  const noise = pack(cloudy(5, 5, 'broad'), cloudy(24, 3, 'fine'), near, cloudy(7, 4, 'other'));

  // The ripples' height, and how it leans both ways.
  const waves = cloudy(9, 4, 'ripples');
  const height = (x: number, y: number) =>
    waves[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)] as number;
  const leanX = new Float32Array(waves.length);
  const leanY = new Float32Array(waves.length);
  for (let i = 0; i < waves.length; i += 1) {
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    leanX[i] = Math.min(1, Math.max(0, 0.5 + 6 * (height(x - 1, y) - height(x + 1, y))));
    leanY[i] = Math.min(1, Math.max(0, 0.5 + 6 * (height(x, y - 1) - height(x, y + 1))));
  }
  const ripples = pack(leanX, leanY, waves, border);

  const { data } = noise.image as { data: Uint8Array };
  const red = (x: number, y: number) => data[(y * SIZE + x) * 4] as number;

  return {
    noise,
    ripples,
    broad(u, v) {
      const x = (u - Math.floor(u)) * SIZE + SIZE - 0.5;
      const y = (v - Math.floor(v)) * SIZE + SIZE - 0.5;
      const [left, top] = [Math.floor(x) % SIZE, Math.floor(y) % SIZE];
      const [right, below] = [(left + 1) % SIZE, (top + 1) % SIZE];
      const [fx, fy] = [x % 1, y % 1];
      const upper = red(left, top) * (1 - fx) + red(right, top) * fx;
      const lower = red(left, below) * (1 - fx) + red(right, below) * fx;
      return (upper * (1 - fy) + lower * fy) / 255;
    },
    dispose() {
      noise.dispose();
      ripples.dispose();
    },
  };
}
