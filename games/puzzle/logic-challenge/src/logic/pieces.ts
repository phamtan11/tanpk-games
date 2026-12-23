/**
 * Pieces (docs/logic-challenge-concept.md, "Pieces and rules"): one to four shapes on a card.
 * Every feature has a name, so every piece can be said in words, and there's no colour.
 */
export type Feature = 'shape' | 'count' | 'size' | 'fill';
export const FEATURES: readonly Feature[] = ['shape', 'count', 'size', 'fill'];

/** shape: circle, square, triangle, hexagon. count: 1–4. size: small to large. fill: empty, half, full. */
export interface Piece {
  readonly shape: number;
  readonly count: number;
  readonly size: number;
  readonly fill: number;
}

/** The values a generated grid uses. */
export const VALUES: Readonly<Record<Feature, readonly number[]>> = {
  shape: [0, 1, 2, 3],
  count: [1, 2, 3, 4],
  size: [0, 1, 2],
  fill: [0, 1, 2],
};

/** Features whose values have an order, so they can step. */
export const ORDERED: Readonly<Record<Feature, boolean>> = {
  shape: false,
  count: true,
  size: true,
  fill: true,
};

export const SHAPES = ['circle', 'square', 'triangle', 'hexagon'] as const;
export const SIZES = ['small', 'medium', 'large'] as const;
export const FILLS = ['empty', 'half-filled', 'filled'] as const;

export const samePiece = (a: Piece, b: Piece): boolean => FEATURES.every((f) => a[f] === b[f]);

const word = (list: readonly string[], value: number): string => list[value] ?? '?';
const plural = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** "2 small half-filled triangles": how a screen reader, and the explanations, name a piece. */
export function describe(p: Piece): string {
  const noun = `${word(SIZES, p.size)} ${word(FILLS, p.fill)} ${word(SHAPES, p.shape)}`;
  return plural(p.count, noun);
}

/** One feature's value in words, as in "Your piece has filled shapes". */
export function valueText(feature: Feature, value: number): string {
  if (feature === 'shape') return `${word(SHAPES, value)}s`;
  if (feature === 'count') return plural(value, 'shape');
  if (feature === 'size') return `${word(SIZES, value)} shapes`;
  return `${word(FILLS, value)} shapes`;
}
