/**
 * Drawing a piece (docs/logic-challenge-concept.md, "Visual identity"): one to four shapes on a
 * 100 × 100 card, each small, medium or large, and empty, half-filled or filled. Every shape is
 * a path in currentColor, so forced colours keep it. A half fill is the lower half.
 */
import type { Piece } from '../logic/pieces.ts';

/** Where the shapes sit, by how many there are. */
const SLOTS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[50, 50]],
  2: [
    [27, 50],
    [73, 50],
  ],
  3: [
    [50, 27],
    [27, 73],
    [73, 73],
  ],
  4: [
    [27, 27],
    [73, 27],
    [27, 73],
    [73, 73],
  ],
};

/** Small, medium and large, as a share of the card: the smallest still shows a half fill. */
export const SHAPE_SIZES: readonly number[] = [22, 31, 40];

export interface Drawn {
  /** The shape's outline. */
  readonly outline: string;
  /** Its lower half, filled when the piece is half-filled. */
  readonly half: string;
}

const n = (v: number): string => String(Math.round(v * 10) / 10);
const polygon = (points: readonly (readonly [number, number])[]): string =>
  `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;

function shape(kind: number, x: number, y: number, size: number): Drawn {
  const r = size / 2;
  if (kind === 0) {
    const arc = `A${n(r)} ${n(r)} 0 0 0`;
    return {
      outline: `M${n(x - r)} ${n(y)}${arc} ${n(x + r)} ${n(y)}${arc} ${n(x - r)} ${n(y)}Z`,
      half: `M${n(x - r)} ${n(y)}${arc} ${n(x + r)} ${n(y)}Z`,
    };
  }
  if (kind === 1) {
    const h = (size * 0.86) / 2;
    return {
      outline: polygon([
        [x - h, y - h],
        [x + h, y - h],
        [x + h, y + h],
        [x - h, y + h],
      ]),
      half: polygon([
        [x - h, y],
        [x + h, y],
        [x + h, y + h],
        [x - h, y + h],
      ]),
    };
  }
  if (kind === 2) {
    const w = size * 1.04;
    const top = y - size * 0.45;
    const bottom = y + size * 0.45;
    return {
      outline: polygon([
        [x, top],
        [x + w / 2, bottom],
        [x - w / 2, bottom],
      ]),
      half: polygon([
        [x - w / 4, y],
        [x + w / 4, y],
        [x + w / 2, bottom],
        [x - w / 2, bottom],
      ]),
    };
  }
  // A hexagon with flat top and bottom.
  const R = size * 0.54;
  const k = R * 0.866;
  const lower: [number, number][] = [
    [x + R, y],
    [x + R / 2, y + k],
    [x - R / 2, y + k],
    [x - R, y],
  ];
  return {
    outline: polygon([...lower, [x - R / 2, y - k], [x + R / 2, y - k]]),
    half: polygon(lower),
  };
}

/** The shapes of a piece, in reading order. */
export function draw(piece: Piece): Drawn[] {
  const size = SHAPE_SIZES[piece.size] ?? SHAPE_SIZES[1] ?? 31;
  return (SLOTS[piece.count] ?? []).map(([x, y]) => shape(piece.shape, x, y, size));
}
