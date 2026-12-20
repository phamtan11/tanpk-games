import { describe, expect, it } from 'vitest';
import { createRng, seedFromString } from '../src/rng.ts';

describe('createRng', () => {
  it('gives the same sequence for the same seed', () => {
    const a = createRng('2026-12-20');
    const b = createRng('2026-12-20');
    const seqA = Array.from({ length: 5 }, () => a.next());
    const seqB = Array.from({ length: 5 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('gives different sequences for different seeds', () => {
    expect(createRng('2026-12-20').next()).not.toBe(createRng('2026-12-21').next());
  });

  it('keeps next() in [0, 1)', () => {
    const rng = createRng(42);
    for (let i = 0; i < 10_000; i++) {
      const n = rng.next();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });

  it('int() covers the whole inclusive range', () => {
    const rng = createRng(7);
    const seen = new Set<number>();
    for (let i = 0; i < 1_000; i++) seen.add(rng.int(1, 4));
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
  });

  it('int() rejects an empty or non-integer range', () => {
    const rng = createRng(1);
    expect(() => rng.int(5, 4)).toThrow(RangeError);
    expect(() => rng.int(0.5, 4)).toThrow(RangeError);
  });

  it('shuffle() keeps every item and leaves the input alone', () => {
    const input = ['migrate', 'mitigate', 'motivate', 'mandate'] as const;
    const out = createRng('round-1').shuffle(input);
    expect(out).toHaveLength(4);
    expect([...out].sort()).toEqual([...input].sort());
    expect(input).toEqual(['migrate', 'mitigate', 'motivate', 'mandate']);
  });
});

describe('seedFromString', () => {
  it('is stable and unsigned', () => {
    expect(seedFromString('tanpk')).toBe(seedFromString('tanpk'));
    expect(seedFromString('tanpk')).toBeGreaterThanOrEqual(0);
  });
});
