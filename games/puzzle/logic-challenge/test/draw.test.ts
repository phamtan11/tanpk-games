import { describe, expect, it } from 'vitest';
import { VALUES, type Piece } from '../src/logic/pieces.ts';
import { draw, SHAPE_SIZES } from '../src/ui/draw.ts';

const every: Piece[] = VALUES.shape.flatMap((shape) =>
  VALUES.count.flatMap((count) =>
    VALUES.size.flatMap((size) => VALUES.fill.map((fill) => ({ shape, count, size, fill }))),
  ),
);

describe('drawing a piece', () => {
  it('draws one shape for each in the count, as closed paths inside the card', () => {
    for (const piece of every) {
      const shapes = draw(piece);
      expect(shapes).toHaveLength(piece.count);
      for (const { outline, half } of shapes) {
        for (const path of [outline, half]) {
          expect(path).toMatch(/^M.*Z$/);
          const numbers = path.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
          expect(numbers.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)).toBe(true);
        }
      }
    }
  });

  it('keeps the shapes apart, even when large', () => {
    const [small = 0, , large = 0] = SHAPE_SIZES;
    // Four slots are 46 apart: a large hexagon (1.08 × size wide) still leaves a gap.
    expect(large * 1.08).toBeLessThan(46);
    // The smallest shape is 22% of the card, so a half fill still shows.
    expect(small).toBeGreaterThanOrEqual(22);
  });

  it('draws different pieces differently', () => {
    const drawn = new Set(every.map((piece) => JSON.stringify(draw(piece))));
    // Fill changes only how the paths are painted, not the paths.
    expect(drawn.size).toBe(every.length / VALUES.fill.length);
  });
});
