/**
 * The world's colours (docs/inner-journey/game-design.md, "Look"). Everything in the scene takes
 * its colour from here, whatever its source, so things from different makers belong together.
 */
import { Color } from 'three';

export const PALETTE = {
  night: '#10292f',
  mist: '#e9f3f0',
  teal: '#1f5c63',
  river: '#4fa3a5',
  moss: '#7e9b6a',
  gold: '#f2c46d',
  lavender: '#a98be0',
  earth: '#8a6b4e',
  /** Only for the big tree at the start and its petals. */
  blossom: '#e09ac8',
} as const;

export type Ink = keyof typeof PALETTE;

/** A colour of the palette, or one part of the way from it to another. */
export function ink(name: Ink, towards?: Ink, part = 0.5): Color {
  const colour = new Color(PALETTE[name]);
  return towards ? colour.lerp(new Color(PALETTE[towards]), part) : colour;
}
