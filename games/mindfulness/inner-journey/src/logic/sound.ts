/**
 * Sounds as numbers, so they can be tested without a loudspeaker: how a recording is made to go
 * round without a seam, what a footstep sounds like, and how loud a thing is from where one
 * stands. world/audio.ts plays them.
 */
import type { Deck } from '../content/river.ts';
import { createRng } from './noise.ts';
import type { Ground } from './terrain.ts';

/**
 * A recording that goes round for ever: its last seconds are blended into its first, so the end
 * runs on into the beginning. What comes back is shorter by `fade` samples.
 */
export function seamless(samples: Float32Array, fade: number): Float32Array {
  const blend = Math.min(Math.max(0, Math.floor(fade)), Math.floor(samples.length / 2));
  const out = samples.slice(0, samples.length - blend);
  for (let i = 0; i < blend; i += 1) {
    // Two noises that know nothing of each other keep their loudness with these two curves.
    const t = ((i + 0.5) / blend) * (Math.PI / 2);
    out[i] = samples[i]! * Math.sin(t) + samples[out.length + i]! * Math.cos(t);
  }
  return out;
}

export const SURFACES = ['grass', 'sand', 'earth', 'water', 'stone', 'wood'] as const;
export type Surface = (typeof SURFACES)[number];
/** So that two steps in a row never sound the same. */
export const VARIATIONS = 4;

interface Tread {
  readonly seconds: number;
  /** The band it's in, in hertz. */
  readonly low: number;
  readonly high: number;
  /** How much of it is single grains and blades, 0 to 1. */
  readonly crackle: number;
  /** The loudest it gets, 0 to 1. */
  readonly level: number;
  /** Drops that fall back. */
  readonly drops: number;
}

const TREADS: Readonly<Record<Surface, Tread>> = {
  grass: { seconds: 0.26, low: 900, high: 5200, crackle: 0.45, level: 0.46, drops: 0 },
  sand: { seconds: 0.24, low: 350, high: 2600, crackle: 0.25, level: 0.44, drops: 0 },
  earth: { seconds: 0.2, low: 120, high: 1300, crackle: 0.15, level: 0.5, drops: 0 },
  water: { seconds: 0.5, low: 260, high: 3400, crackle: 0.1, level: 0.42, drops: 5 },
  stone: { seconds: 0.16, low: 420, high: 3000, crackle: 0.3, level: 0.4, drops: 0 },
  wood: { seconds: 0.24, low: 90, high: 720, crackle: 0.08, level: 0.52, drops: 0 },
};

/** One press of the foot: quick to come, slower to go. */
const press = (t: number, start: number, length: number): number => {
  const at = (t - start) / length;
  return at <= 0 || at >= 1 ? 0 : Math.sin(Math.PI * Math.sqrt(at)) ** 2;
};

/** One footstep, as samples: the heel, then the sole. `variation` picks one of a few. */
export function footstep(surface: Surface, variation: number, rate: number): Float32Array {
  const { seconds, low, high, crackle, level, drops } = TREADS[surface];
  const rng = createRng(`inner-journey/step/${surface}/${variation}`);
  const out = new Float32Array(Math.round(seconds * rate));
  const part = (hertz: number) => 1 - Math.exp((-2 * Math.PI * hertz) / rate);
  const [quick, slow] = [part(high), part(low)];
  const sole = 0.24 + 0.1 * rng.next();
  let bright = 0;
  let dark = 0;
  for (let i = 0; i < out.length; i += 1) {
    const t = i / out.length;
    const grain = rng.next() < 0.02 ? 1 + 9 * crackle : 1 - 0.7 * crackle;
    bright += ((rng.next() * 2 - 1) * grain - bright) * quick;
    dark += (bright - dark) * slow;
    out[i] = (bright - dark) * (press(t, 0, 0.45) + 0.8 * press(t, sole, 0.7));
  }
  for (let n = 0; n < drops; n += 1) {
    // A drop is a short tone that rises.
    const start = (0.2 + 0.55 * rng.next()) * seconds;
    const hertz = 420 + 700 * rng.next();
    const loud = 0.05 + 0.08 * rng.next();
    let turn = 0;
    for (let i = Math.floor(start * rate); i < out.length; i += 1) {
      const age = i / rate - start;
      turn += (2 * Math.PI * hertz * (1 + 5 * age)) / rate;
      out[i]! += Math.sin(turn) * loud * Math.exp(-age * 42) * Math.min(1, age * 900);
    }
  }
  // As loud as each other to the ear: by what they are on the whole, not by their one loudest grain.
  const mean = Math.sqrt(out.reduce((sum, value) => sum + value * value, 1e-9) / out.length);
  // It ends in silence, or it would click.
  const tail = Math.round(0.01 * rate);
  return out.map(
    (value, i) => level * Math.tanh(value / (3 * mean)) * Math.min(1, (out.length - 1 - i) / tail),
  );
}

/** What's under the Wanderer's feet. */
export function underfoot({
  depth,
  sand,
  path,
  deck,
}: Pick<Ground, 'depth' | 'sand' | 'path'> & { readonly deck?: Deck }): Surface {
  if (deck) return deck === 'wood' ? 'wood' : 'stone';
  if (depth > 0.02) return 'water';
  if (sand > 0.5) return 'sand';
  return path > 0.5 ? 'earth' : 'grass';
}

/**
 * Rushing air, for two ears: noise that never quite holds still, so it's never a hiss. It goes
 * round without a seam. The filters it's played through make it wind, or leaves (world/audio.ts).
 */
export function rushing(seconds: number, rate: number): readonly [Float32Array, Float32Array] {
  const ear = (name: string): Float32Array => {
    const rng = createRng(`inner-journey/air/${name}`);
    const out = new Float32Array(Math.round((seconds + 1) * rate));
    // Flutters of about a tenth of a second, each eased into the next.
    const flutter = Math.round(0.11 * rate);
    let [from, to] = [0.8, 0.8];
    for (let i = 0; i < out.length; i += 1) {
      const at = (i % flutter) / flutter;
      if (at === 0) [from, to] = [to, 0.55 + 0.45 * rng.next()];
      out[i] = (rng.next() * 2 - 1) * (from + (to - from) * at * at * (3 - 2 * at));
    }
    return seamless(out, rate);
  };
  return [ear('left'), ear('right')];
}

/**
 * The one scale of everything that's played, in hertz: five notes that go together in any order,
 * so whatever the player touches is in tune with what's already sounding.
 */
export const SCALE = {
  a2: 110,
  b2: 123.47,
  d3: 146.83,
  e3: 164.81,
  fis3: 185,
  a3: 220,
  b3: 246.94,
  d4: 293.66,
  e4: 329.63,
  fis4: 369.99,
  a4: 440,
  b4: 493.88,
  d5: 587.33,
  e5: 659.26,
  fis5: 739.99,
  a5: 880,
  d6: 1174.66,
} as const;
export type Note = keyof typeof SCALE;

/** One of the tones that a note is made of. */
export interface Partial {
  /** Its pitch, as a part of the note's. */
  readonly by: number;
  readonly loud: number;
  /** How long it rings, as a part of the note's length. */
  readonly ring: number;
}

/**
 * A note is a small bowl that's struck and rings out. `soft`, 0 to 1, takes away the strike and
 * the high tones, until it's only breathed. Together they're never louder than 1.
 */
export function bowl(soft: number): readonly Partial[] {
  // The tones of a bowl aren't whole multiples. A second one, a hair away, makes it beat.
  const tones = [
    { by: 1, loud: 1, ring: 1 },
    { by: 1.0035, loud: 0.45, ring: 1 },
    { by: 2.71, loud: 0.3 * (1 - 0.8 * soft), ring: 0.42 },
    { by: 5.15, loud: 0.12 * (1 - soft), ring: 0.2 },
  ].filter(({ loud }) => loud > 0);
  const all = tones.reduce((sum, { loud }) => sum + loud, 0);
  return tones.map((tone) => ({ ...tone, loud: tone.loud / all }));
}

/** How loud something is from a distance: 1 right there, a quarter at `reach`, never quite gone. */
export const nearness = (distance: number, reach: number): number =>
  1 / (1 + 3 * (Math.max(0, distance) / reach) ** 2);

/**
 * How far to the right something sounds, -1 to 1, for someone who looks along `yaw` (as in
 * walk.ts). Close by it comes from everywhere.
 */
export function side(dx: number, dz: number, yaw: number, close: number): number {
  const distance = Math.hypot(dx, dz);
  if (distance < 1e-6) return 0;
  const right = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance;
  return right * Math.min(1, distance / close);
}
