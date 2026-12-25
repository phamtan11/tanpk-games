/**
 * The map: where the islands are, how the river runs, and what stands where. Metres, with x to
 * the east, z to the south and y up. The rules read it (logic/terrain.ts), and so does the 3D
 * world, so feet, water and pictures always agree. docs/inner-journey/game-design.md, "The world".
 *
 * The shore is finished. The other islands are drawn from far away until IJ2 builds them.
 */
import type { AreaId } from './ids.ts';

export interface Point {
  readonly x: number;
  readonly z: number;
}

/** The river, from upstream to downstream. */
export interface RiverPoint extends Point {
  /** Half its width. */
  readonly half: number;
  /** The height of its surface. */
  readonly level: number;
  /** The depth in the middle. */
  readonly depth: number;
  /** How wide the bank is that leads down to it: a wide one is a beach. */
  readonly bank: number;
}

export interface Hill extends Point {
  readonly radius: number;
  readonly height: number;
}

/** A place where the river has left its sand: low and flat, above the water. */
export interface Beach extends Point {
  readonly radius: number;
}

/** An area, or an islet that's only there to be seen: it has no name on the screen. */
export type IslandId = AreaId | IsletId;
export type IsletId = 'islet' | 'below' | 'beyond';

export interface Island {
  readonly id: IslandId;
  readonly centre: Point;
  /** Half its size: east to west, and north to south. */
  readonly half: Point;
  /** The land between its lowest and its highest ground, before the hills. */
  readonly low: number;
  readonly high: number;
  readonly hills: readonly Hill[];
  readonly beaches: readonly Beach[];
  readonly river: readonly RiverPoint[];
  /** The path walked by everyone before. */
  readonly path: readonly Point[];
}

const shore: Island = {
  id: 'shore',
  centre: { x: 0, z: -5 },
  half: { x: 24, z: 24.5 },
  low: 0.35,
  high: 1.25,
  hills: [
    // A knoll to look out from, over the lagoon.
    { x: 13.5, z: -13, radius: 10, height: 1.9 },
    // The rise the big tree stands on.
    { x: 11, z: 4, radius: 8, height: 0.7 },
    { x: -16.5, z: -4, radius: 9, height: 1.3 },
    { x: -15, z: 9, radius: 6, height: 0.5 },
  ],
  beaches: [
    // Where the walk begins.
    { x: 3.4, z: 13.6, radius: 7.4 },
    // The landing by the lagoon.
    { x: 3.8, z: -15.4, radius: 3.4 },
  ],
  river: [
    // The lagoon, under the small falls from the next island.
    { x: 1.6, z: -29.5, half: 3.4, level: 0, depth: 1.5, bank: 1.2 },
    { x: 1, z: -25, half: 6.6, level: 0, depth: 1.9, bank: 1.8 },
    { x: -0.6, z: -20.6, half: 7.4, level: 0, depth: 1.8, bank: 2.6 },
    { x: -3.4, z: -16, half: 4.6, level: 0, depth: 1.3, bank: 2.4 },
    // The river proper.
    { x: -5.8, z: -11.4, half: 2.5, level: -0.03, depth: 0.95, bank: 2.5 },
    { x: -6.7, z: -6, half: 2.05, level: -0.07, depth: 0.85, bank: 2.4 },
    { x: -5.6, z: -0.6, half: 2.1, level: -0.11, depth: 0.8, bank: 2.6 },
    { x: -4.9, z: 4.2, half: 2.7, level: -0.15, depth: 0.6, bank: 3.2 },
    // It spreads out over the beach, shallow enough to wade, and goes over the edge.
    { x: -5.6, z: 8.6, half: 4.2, level: -0.19, depth: 0.36, bank: 4.4 },
    { x: -6.2, z: 13, half: 6.4, level: -0.23, depth: 0.29, bank: 5.6 },
    { x: -6, z: 17, half: 7.4, level: -0.27, depth: 0.27, bank: 6 },
    { x: -6, z: 22, half: 7.6, level: -0.3, depth: 0.27, bank: 6 },
  ],
  path: [
    { x: 3.4, z: 15 },
    { x: 1.8, z: 10.6 },
    { x: 1.2, z: 5.4 },
    { x: 0.1, z: 0 },
    { x: -1.4, z: -5.4 },
    { x: 0.4, z: -10.4 },
    { x: 5, z: -13.6 },
    { x: 10, z: -14 },
    { x: 13.4, z: -13 },
  ],
};

const path: Island = {
  id: 'path',
  centre: { x: -8, z: -49 },
  half: { x: 21, z: 23 },
  low: 3.2,
  high: 4.6,
  hills: [
    { x: -17, z: -46, radius: 13, height: 1.8 },
    { x: 7, z: -52, radius: 7, height: 1 },
  ],
  beaches: [],
  river: [
    { x: 3.5, z: -69, half: 2.6, level: 3.3, depth: 1, bank: 1.4 },
    { x: 4.4, z: -61, half: 2.4, level: 3.2, depth: 0.9, bank: 1.6 },
    { x: 1.4, z: -53, half: 2, level: 3.1, depth: 0.8, bank: 1.6 },
    { x: 2.4, z: -45, half: 2, level: 3, depth: 0.8, bank: 1.5 },
    { x: 1.2, z: -37, half: 2, level: 2.9, depth: 0.7, bank: 1.4 },
    { x: 1.6, z: -26, half: 2, level: 2.85, depth: 0.5, bank: 1 },
  ],
  path: [
    { x: -14, z: -30 },
    { x: -19, z: -41 },
    { x: -9, z: -49 },
    { x: -13, z: -59 },
    { x: -6, z: -68 },
  ],
};

const river: Island = {
  id: 'river',
  centre: { x: 2, z: -93 },
  half: { x: 27, z: 25 },
  low: 7.2,
  high: 8.8,
  hills: [
    { x: -14, z: -88, radius: 11, height: 1.6 },
    { x: 21, z: -90, radius: 9, height: 1.4 },
  ],
  beaches: [],
  river: [
    { x: 1, z: -119, half: 3, level: 7.5, depth: 1.2, bank: 1.6 },
    { x: -2, z: -109, half: 4.4, level: 7.4, depth: 1.2, bank: 2.4 },
    { x: -7, z: -99, half: 4, level: 7.3, depth: 1.1, bank: 2.6 },
    { x: -5, z: -89, half: 4.4, level: 7.2, depth: 1.1, bank: 2.4 },
    { x: 1, z: -80, half: 3.2, level: 7.1, depth: 0.9, bank: 1.8 },
    { x: 3.2, z: -66, half: 2.8, level: 7, depth: 0.6, bank: 1.2 },
  ],
  path: [
    { x: -6, z: -72 },
    { x: -13, z: -86 },
    { x: 14, z: -96 },
    { x: 1, z: -114 },
  ],
};

const falls: Island = {
  id: 'falls',
  centre: { x: 0, z: -141 },
  half: { x: 27, z: 25 },
  low: 12.4,
  high: 13.8,
  hills: [],
  beaches: [],
  river: [
    { x: 0, z: -156, half: 6, level: 12.4, depth: 2, bank: 1.6 },
    { x: 0, z: -146, half: 8, level: 12.4, depth: 2, bank: 2.4 },
    { x: 1, z: -136, half: 5, level: 12.3, depth: 1.4, bank: 2.4 },
    { x: 1.5, z: -126, half: 3.2, level: 12.2, depth: 1, bank: 1.6 },
    { x: 1, z: -114, half: 3, level: 12.1, depth: 0.6, bank: 1.2 },
  ],
  path: [
    { x: 0, z: -118 },
    { x: 9, z: -128 },
    { x: 9, z: -142 },
  ],
};

const islet: Island = {
  id: 'islet',
  centre: { x: 42, z: -97 },
  half: { x: 9, z: 10 },
  low: 7.8,
  high: 8.6,
  hills: [],
  beaches: [],
  river: [],
  path: [],
};

/** Downstream, where the walk doesn't go: lower than the shore, so the world goes on under it. */
const below: Island = {
  ...islet,
  id: 'below',
  centre: { x: -27, z: 70 },
  half: { x: 12, z: 9 },
  low: -7.4,
  high: -5.6,
};
const beyond: Island = {
  ...islet,
  id: 'beyond',
  centre: { x: 17, z: 112 },
  half: { x: 18, z: 12 },
  low: -13,
  high: -10,
};

export const ISLANDS: Readonly<Record<IslandId, Island>> = {
  shore,
  path,
  river,
  islet,
  falls,
  below,
  beyond,
};

/** The great waterfall that the whole walk leads to: where it stands, and how it falls. */
export const GREAT_FALLS = { x: 0, z: -156, foot: 12.4, top: 45, half: 7.5 } as const;

/** Where the walk begins, facing the falls. */
export const START = { x: 2, z: 12, facing: { x: 0, z: -156 } } as const;

/** The trees' shapes, by the names they have in the models (scripts/assets.mjs). */
export type TreeKind = 'oak' | 'elder' | 'round' | 'young' | 'tall' | 'pine' | 'bare';

export interface Tree extends Point {
  readonly kind: TreeKind;
  readonly scale: number;
  /** Which way it's turned, in radians. */
  readonly turn: number;
}

/** The shore's trees, each placed by hand: they frame the river and never stand in its way. */
export const SHORE_TREES: readonly Tree[] = [
  // The big one, on its rise, that the first view leans on.
  { kind: 'elder', x: 10.9, z: 3.6, scale: 0.62, turn: 2.4 },
  { kind: 'young', x: 17.6, z: 0.6, scale: 0.95, turn: 0.7 },
  { kind: 'round', x: 18.6, z: 7.4, scale: 1, turn: 4 },
  // Around the knoll.
  { kind: 'oak', x: 19, z: -11, scale: 0.55, turn: 1.1 },
  { kind: 'round', x: 9.6, z: -20.6, scale: 1.05, turn: 5.2 },
  { kind: 'pine', x: 17, z: -18.4, scale: 0.9, turn: 0.4 },
  { kind: 'young', x: 12.4, z: -23, scale: 0.85, turn: 2.2 },
  // Across the river.
  { kind: 'oak', x: -14.6, z: -5.6, scale: 0.6, turn: 5.6 },
  { kind: 'round', x: -18.4, z: 0.4, scale: 1.05, turn: 3.3 },
  { kind: 'tall', x: -12.6, z: -14.6, scale: 0.9, turn: 1.9 },
  { kind: 'pine', x: -17, z: -13.4, scale: 1, turn: 2.8 },
  { kind: 'young', x: -11.8, z: -21, scale: 0.9, turn: 0.2 },
  { kind: 'pine', x: -20, z: -8, scale: 0.8, turn: 4.4 },
  // The bare one, by the beach.
  { kind: 'bare', x: -16.8, z: 9.6, scale: 0.62, turn: 0.9 },
];

export interface Rock extends Point {
  readonly kind: 0 | 1 | 2;
  /** Its size: about 3 m across at 1. */
  readonly scale: number;
  readonly turn: number;
  /** How deep it sits in the ground, as a part of its height. */
  readonly sunk: number;
}

/** The shore's boulders. Pebbles and smaller stones are scattered by seed. */
export const SHORE_ROCKS: readonly Rock[] = [
  // Where the river leaves the lagoon.
  { kind: 2, x: -9, z: -13.6, scale: 0.8, turn: 0.6, sunk: 0.3 },
  { kind: 0, x: -1.9, z: -12.4, scale: 0.5, turn: 2.1, sunk: 0.35 },
  { kind: 1, x: -3.2, z: -11.6, scale: 0.34, turn: 4.4, sunk: 0.35 },
  // In the stream.
  { kind: 1, x: -7.2, z: -4.4, scale: 0.3, turn: 1, sunk: 0.4 },
  { kind: 0, x: -5, z: -2.2, scale: 0.26, turn: 3.7, sunk: 0.4 },
  { kind: 2, x: -3.9, z: 5.6, scale: 0.28, turn: 5, sunk: 0.42 },
  // At the edge, where the water goes over.
  { kind: 0, x: -12.6, z: 16.2, scale: 0.62, turn: 0.3, sunk: 0.35 },
  { kind: 1, x: -3, z: 18.2, scale: 0.42, turn: 2.6, sunk: 0.4 },
  { kind: 2, x: 2.6, z: 18.4, scale: 0.7, turn: 4.1, sunk: 0.32 },
  // Around the meadow.
  { kind: 0, x: 8.2, z: 8.8, scale: 0.4, turn: 1.4, sunk: 0.4 },
  { kind: 2, x: 16.4, z: 2.6, scale: 0.55, turn: 2.9, sunk: 0.35 },
  { kind: 1, x: 6.4, z: -5.4, scale: 0.5, turn: 0.2, sunk: 0.4 },
  { kind: 0, x: 7.6, z: -4.4, scale: 0.28, turn: 3, sunk: 0.4 },
  { kind: 2, x: 11.2, z: -18.2, scale: 0.75, turn: 5.5, sunk: 0.3 },
  { kind: 0, x: 8.4, z: -17.2, scale: 0.45, turn: 0.8, sunk: 0.35 },
  { kind: 0, x: -11.4, z: -9.6, scale: 0.5, turn: 4.7, sunk: 0.4 },
  { kind: 1, x: -11, z: 1.8, scale: 0.42, turn: 1.7, sunk: 0.4 },
];

/** A log the water left: its two ends. */
export const DRIFTWOOD = {
  from: { x: 7.4, z: 11.4 },
  to: { x: 10.4, z: 9.4 },
  radius: 0.2,
} as const;
