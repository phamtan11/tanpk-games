/**
 * The five seats, clockwise from you at the bottom of the table (docs/poker-concept.md,
 * Opponents). Each opponent has one of the portal's four shapes as an avatar.
 */
export type Style = 'conservative' | 'aggressive' | 'casual' | 'strategic';
export type Shape = 'circle' | 'hexagon' | 'square' | 'triangle';

export interface Player {
  readonly id: string;
  readonly name: string;
}

export interface Opponent extends Player {
  readonly style: Style;
  readonly shape: Shape;
}

export const YOU = 0;

export const OPPONENTS: readonly Opponent[] = [
  { id: 'ha', name: 'Hà', style: 'conservative', shape: 'circle' },
  { id: 'dung', name: 'Dũng', style: 'aggressive', shape: 'hexagon' },
  { id: 'mai', name: 'Mai', style: 'casual', shape: 'square' },
  { id: 'quan', name: 'Quân', style: 'strategic', shape: 'triangle' },
];

export const STYLES: readonly Style[] = OPPONENTS.map((o) => o.style);

export const SEATS: readonly Player[] = [{ id: 'you', name: 'You' }, ...OPPONENTS];
export const SEAT_COUNT = SEATS.length;
