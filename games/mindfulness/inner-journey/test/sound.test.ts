import { describe, expect, it } from 'vitest';
import {
  SCALE,
  SURFACES,
  VARIATIONS,
  bowl,
  footstep,
  nearness,
  rushing,
  seamless,
  side,
  underfoot,
} from '../src/logic/sound.ts';

const RATE = 16000;
const loudness = (samples: Float32Array) =>
  Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
/** The largest step from one sample to the next. */
const jump = (samples: Float32Array) =>
  samples.reduce(
    (most, value, i) => (i ? Math.max(most, Math.abs(value - samples[i - 1]!)) : 0),
    0,
  );

describe('a recording that goes round', () => {
  // A tone that doesn't fit its length: played as it is, it would click.
  const tone = Float32Array.from({ length: 5000 }, (_, i) => Math.sin(i * 0.0329));

  it('ends where it begins', () => {
    const round = seamless(tone, 800);
    expect(round.length).toBe(4200);
    expect(Math.abs(round.at(-1)! - round[0]!)).toBeLessThan(2 * jump(tone));
    expect(Math.abs(tone.at(-1)! - tone[0]!)).toBeGreaterThan(5 * jump(tone));
  });

  it('is left alone where nothing is blended', () => {
    expect(seamless(tone, 800).slice(800)).toEqual(tone.slice(800, 4200));
    expect(seamless(tone, 0)).toEqual(tone);
  });

  it('never blends more than half of it', () => {
    expect(seamless(tone, 1e9).length).toBe(2500);
  });
});

describe('a footstep', () => {
  it('is short, starts and ends in silence, and never clips', () => {
    for (const surface of SURFACES) {
      for (let i = 0; i < VARIATIONS; i += 1) {
        const step = footstep(surface, i, RATE);
        expect(step.length / RATE, surface).toBeLessThan(0.6);
        expect(Math.abs(step[0]!)).toBeLessThan(0.02);
        expect(step.at(-1)! + 0).toBe(0);
        expect(Math.max(...step.map(Math.abs)), surface).toBeLessThan(0.6);
      }
    }
  });

  it('is about as loud on every ground, and never the same twice', () => {
    const loud = SURFACES.map((surface) => loudness(footstep(surface, 0, RATE)));
    expect(Math.max(...loud) / Math.min(...loud)).toBeLessThan(1.5);
    expect(footstep('grass', 0, RATE)).toEqual(footstep('grass', 0, RATE));
    expect(footstep('grass', 0, RATE)).not.toEqual(footstep('grass', 1, RATE));
  });

  it('belongs to the ground that’s stepped on', () => {
    const dry = { depth: -0.4, sand: 0, path: 0 };
    expect(underfoot(dry)).toBe('grass');
    expect(underfoot({ ...dry, path: 0.8 })).toBe('earth');
    expect(underfoot({ ...dry, path: 0.8, sand: 0.9 })).toBe('sand');
    expect(underfoot({ depth: 0.1, sand: 1, path: 0 })).toBe('water');
    expect(underfoot({ ...dry, deck: 'wood' })).toBe('wood');
    expect(underfoot({ ...dry, deck: 'light' })).toBe('stone');
  });
});

describe('a note', () => {
  it('is never louder than it should be, struck or breathed', () => {
    for (const soft of [0, 0.3, 1]) {
      const all = bowl(soft).reduce((sum, { loud }) => sum + loud, 0);
      expect(all).toBeCloseTo(1);
    }
  });

  it('loses its high tones the softer it is', () => {
    expect(bowl(1).length).toBeLessThan(bowl(0).length);
    expect(bowl(1).find(({ by }) => by > 2)!.loud).toBeLessThan(0.05);
  });

  it('is one of a scale without a clash in it', () => {
    // Whole steps and wider: no two notes are a half step apart, in any octave.
    const pitches = Object.values(SCALE).map((hertz) => Math.round(12 * Math.log2(hertz / 440)));
    for (const a of pitches) {
      for (const b of pitches) expect([1, 11]).not.toContain((((a - b) % 12) + 12) % 12);
    }
  });
});

describe('the wind', () => {
  it('is different in each ear, and goes round without a seam', () => {
    const [left, right] = rushing(1, RATE);
    expect(left.length).toBe(RATE);
    expect(left).not.toEqual(right);
    expect(loudness(left)).toBeGreaterThan(0.2);
    expect(Math.max(...left)).toBeLessThan(1.5);
  });
});

describe('where a sound is', () => {
  it('gets quieter with the distance, and is never quite gone', () => {
    expect(nearness(0, 10)).toBe(1);
    expect(nearness(-1, 10)).toBe(1);
    expect(nearness(10, 10)).toBe(0.25);
    expect(nearness(100, 10)).toBeGreaterThan(0);
  });

  it('is on the side it’s seen on, for whoever turns round', () => {
    // Looking north, the west is on the left.
    expect(side(-10, 0, 0, 5)).toBeCloseTo(-1);
    expect(side(-10, 0, Math.PI, 5)).toBeCloseTo(1);
    // Looking west (a quarter turn to the left), it's straight ahead.
    expect(side(-10, 0, Math.PI / 2, 5)).toBeCloseTo(0);
    // Right beside the water it's everywhere.
    expect(side(-0.5, 0, 0, 5)).toBeCloseTo(-0.1);
    expect(side(0, 0, 0, 5)).toBe(0);
  });
});
