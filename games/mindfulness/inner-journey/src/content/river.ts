/**
 * The map: where the islands are, how the river runs, and what stands where. Metres, with x to
 * the east, z to the south and y up. The rules read it (logic/terrain.ts), and so does the 3D
 * world, so feet, water and pictures always agree. docs/inner-journey/game-design.md, "The world".
 */
import type { AreaId, FragmentId, GateId } from './ids.ts';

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

/** Something round, seen from above. */
export interface Round extends Point {
  readonly radius: number;
}
/** A place where the river has left its sand: low and flat, above the water. */
export type Beach = Round;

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
  /** The path walked by everyone before, and where it goes two ways, the other one. */
  readonly path: readonly Point[];
  readonly branch?: readonly Point[];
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
    { x: -17, z: -50, radius: 11, height: 1.5 },
    { x: 7, z: -52, radius: 7, height: 1 },
    // The foot of the stairs is a little lower than the land around it.
    { x: -7, z: -60, radius: 7, height: -0.5 },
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
    { x: -7, z: -26.4 },
    { x: -11, z: -32 },
    { x: -18.4, z: -38.6 },
    { x: -17, z: -45 },
    { x: -9, z: -48.6 },
    { x: -5, z: -53.4 },
    { x: -7, z: -61.4 },
  ],
};

const river: Island = {
  id: 'river',
  centre: { x: 2, z: -93 },
  half: { x: 27, z: 25 },
  low: 7.2,
  high: 8.8,
  hills: [
    // The Memory Point, above the bend.
    { x: -14, z: -87, radius: 10, height: 1.7 },
    { x: 21, z: -86, radius: 9, height: 0.9 },
  ],
  beaches: [
    // Where the river is wide and shallow, both of its banks.
    { x: -12.4, z: -97.6, radius: 3.6 },
    { x: 1, z: -97, radius: 4 },
  ],
  river: [
    { x: 1, z: -119, half: 3, level: 7.5, depth: 1.2, bank: 1.6 },
    { x: -2, z: -109, half: 4.4, level: 7.4, depth: 1.1, bank: 2.4 },
    { x: -5.6, z: -101.5, half: 5, level: 7.33, depth: 0.32, bank: 3 },
    { x: -6.6, z: -95.5, half: 5, level: 7.28, depth: 0.3, bank: 4.4 },
    { x: -5, z: -87, half: 4.4, level: 7.2, depth: 1.1, bank: 2.4 },
    { x: 1, z: -79, half: 3.2, level: 7.1, depth: 0.9, bank: 1.8 },
    { x: 3.2, z: -66, half: 2.8, level: 7, depth: 0.6, bank: 1.2 },
  ],
  path: [
    { x: -7, z: -71 },
    { x: -9.4, z: -77 },
    { x: -13, z: -84.6 },
    { x: -13.4, z: -92 },
    { x: -10.6, z: -97.4 },
    { x: 1.4, z: -97.4 },
    { x: 10.4, z: -93.4 },
    { x: 19, z: -89.6 },
    { x: 27, z: -92 },
  ],
  branch: [
    { x: 10.4, z: -93.4 },
    { x: 15.4, z: -98 },
    { x: 12.4, z: -104 },
    { x: 8, z: -109 },
  ],
};

const falls: Island = {
  id: 'falls',
  centre: { x: 0, z: -141 },
  half: { x: 27, z: 25 },
  low: 12.4,
  high: 13.6,
  hills: [
    { x: 12.5, z: -139, radius: 6, height: 0.7 },
    { x: -13, z: -136, radius: 7, height: 0.8 },
  ],
  beaches: [
    // Around the pool, where the ending is, and across the water from it.
    { x: 8.6, z: -142.6, radius: 4.4 },
    { x: -9, z: -141, radius: 4 },
  ],
  river: [
    { x: 0, z: -156, half: 7, level: 12.4, depth: 2, bank: 1.6 },
    { x: 0, z: -147, half: 7.6, level: 12.4, depth: 2, bank: 2.4 },
    { x: 0.6, z: -138, half: 5.4, level: 12.32, depth: 1.2, bank: 2.4 },
    { x: 1.4, z: -130.5, half: 4.2, level: 12.24, depth: 0.32, bank: 2.4 },
    { x: 1.6, z: -125.5, half: 3.8, level: 12.2, depth: 0.3, bank: 2.2 },
    { x: 1, z: -114, half: 3, level: 12.1, depth: 0.5, bank: 1.2 },
  ],
  path: [
    { x: 8, z: -118.4 },
    { x: 9.4, z: -124 },
    { x: 11.4, z: -131 },
    { x: 11, z: -137.4 },
    { x: 8.6, z: -141.6 },
  ],
};

const islet: Island = {
  id: 'islet',
  centre: { x: 42, z: -96 },
  half: { x: 10, z: 11 },
  low: 7.7,
  high: 8.3,
  hills: [],
  beaches: [],
  river: [],
  path: [
    { x: 33.6, z: -94 },
    { x: 38, z: -95 },
    { x: 43, z: -95.4 },
  ],
};

/** Downstream, where the walk doesn't go: lower than the shore, so the world goes on under it. */
const below: Island = {
  ...islet,
  path: [],
  id: 'below',
  centre: { x: -27, z: 70 },
  half: { x: 12, z: 9 },
  low: -7.4,
  high: -5.6,
};
const beyond: Island = {
  ...islet,
  path: [],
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
const shoreTrees: readonly Tree[] = [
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
const shoreRocks: readonly Rock[] = [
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

/** The islands the walk goes over, each lying above the ones before it. */
export const WALKED = ['shore', 'path', 'river', 'islet', 'falls'] as const;
export type WalkedId = (typeof WALKED)[number];

/**
 * Flat stones across the ford of the Flowing River, one stride apart. The water between them can be
 * waded, but they say from afar that this is the place to cross.
 */
export const FORD: readonly Round[] = [
  { x: -10.7, z: -97.3, radius: 0.5 },
  { x: -9.55, z: -97.52, radius: 0.44 },
  { x: -8.4, z: -97.28, radius: 0.48 },
  { x: -7.25, z: -97.5, radius: 0.43 },
  { x: -6.1, z: -97.32, radius: 0.5 },
  { x: -4.95, z: -97.54, radius: 0.45 },
  { x: -3.8, z: -97.3, radius: 0.47 },
  { x: -2.65, z: -97.48, radius: 0.5 },
];

/** What a way is made of: its look, and the sound of a step on it. */
export type Deck = 'stones' | 'stairs' | 'light' | 'wood';

/** Something built that's walked on: from one island to the next, or out over the water. */
export interface Way {
  readonly deck: Deck;
  /** What has to be open first. Without one, it's always there. */
  readonly gate?: GateId;
  readonly from: WalkedId;
  /** Where it goes up to. Without one, it ends over the water. */
  readonly to?: WalkedId;
  readonly line: readonly Point[];
  /** Half the width that can be walked on. */
  readonly half: number;
}

export type WayId = GateId | 'jetty';

export const WAYS: Readonly<Record<WayId, Way>> = {
  // Flat stones that rise out of the lagoon and hang there, each a little higher than the last.
  stones: {
    deck: 'stones',
    gate: 'stones',
    from: 'shore',
    to: 'path',
    line: [
      { x: 4, z: -15.5 },
      { x: 1.4, z: -19.2 },
      { x: -2.6, z: -22.8 },
      { x: -7, z: -26.4 },
    ],
    half: 0.5,
  },
  // Old stairs up the rock, lost in mist.
  mist: {
    deck: 'stairs',
    gate: 'mist',
    from: 'path',
    to: 'river',
    line: [
      { x: -7, z: -61 },
      { x: -7, z: -70.4 },
    ],
    half: 1,
  },
  bridge: {
    deck: 'light',
    gate: 'bridge',
    from: 'river',
    to: 'islet',
    line: [
      { x: 27, z: -92 },
      { x: 33.6, z: -94 },
    ],
    half: 0.8,
  },
  arch: {
    deck: 'stairs',
    gate: 'arch',
    from: 'river',
    to: 'falls',
    line: [
      { x: 8, z: -108.6 },
      { x: 8, z: -118 },
    ],
    half: 1,
  },
  jetty: {
    deck: 'wood',
    from: 'river',
    line: [
      { x: -4.6, z: -80.6 },
      { x: -0.4, z: -79.6 },
    ],
    half: 0.7,
  },
};

/**
 * The trees that stand where they mean something. The rest of the woods beyond the shore grow by
 * seed (logic/planting.ts).
 */
export const TREES: Readonly<Record<WalkedId, readonly Tree[]>> = {
  shore: shoreTrees,
  path: [
    // The one with the swing.
    { kind: 'oak', x: -12.9, z: -41.4, scale: 0.72, turn: 0.6 },
    // The one with the ribbons.
    { kind: 'round', x: -8.4, z: -54.4, scale: 1.25, turn: 2.1 },
    // Both sides of the way in.
    { kind: 'tall', x: -11.4, z: -28.8, scale: 1.05, turn: 4.1 },
    { kind: 'round', x: -4.4, z: -30.4, scale: 1.1, turn: 1.2 },
    { kind: 'pine', x: -17.6, z: -29.6, scale: 1.1, turn: 5 },
    { kind: 'young', x: -7.6, z: -36.2, scale: 1.05, turn: 3 },
    { kind: 'tall', x: -21.6, z: -46.2, scale: 1.1, turn: 0.2 },
    { kind: 'pine', x: -14.8, z: -54.4, scale: 1.15, turn: 2.7 },
    { kind: 'round', x: -11.2, z: -63, scale: 1, turn: 3.9 },
    { kind: 'young', x: -3.6, z: -63.6, scale: 0.95, turn: 5.5 },
  ],
  river: [
    // Over the Memory Point.
    { kind: 'oak', x: -18.4, z: -84.2, scale: 0.7, turn: 1.7 },
    { kind: 'young', x: -11.2, z: -73.4, scale: 1, turn: 4.4 },
    // Behind the Silent Stones.
    { kind: 'pine', x: 14.6, z: -79.6, scale: 1.2, turn: 0.8 },
    { kind: 'round', x: 20.6, z: -78.4, scale: 1.1, turn: 2.5 },
    { kind: 'pine', x: 26, z: -81.4, scale: 1.1, turn: 5.1 },
    // Beside the arch.
    { kind: 'tall', x: 12.6, z: -111, scale: 1.1, turn: 3.2 },
  ],
  islet: [
    { kind: 'elder', x: 39.4, z: -103, scale: 0.42, turn: 4.6 },
    { kind: 'young', x: 49, z: -96.4, scale: 0.8, turn: 1 },
  ],
  falls: [
    { kind: 'oak', x: 14.6, z: -127, scale: 0.62, turn: 2.2 },
    { kind: 'round', x: -8.8, z: -127.6, scale: 1.1, turn: 0.5 },
    { kind: 'pine', x: 16.4, z: -136, scale: 1.15, turn: 3.6 },
    { kind: 'pine', x: -15.4, z: -133.4, scale: 1.2, turn: 5.3 },
    { kind: 'tall', x: -15.6, z: -144.6, scale: 1.1, turn: 1.4 },
  ],
};

export const ROCKS: Readonly<Record<WalkedId, readonly Rock[]>> = {
  shore: shoreRocks,
  path: [
    { kind: 0, x: -4.4, z: -27, scale: 0.55, turn: 1, sunk: 0.35 },
    { kind: 2, x: -14.6, z: -38.4, scale: 0.6, turn: 2, sunk: 0.35 },
    { kind: 1, x: -21, z: -36.4, scale: 0.6, turn: 5, sunk: 0.35 },
    { kind: 0, x: -5.6, z: -45.6, scale: 0.7, turn: 0.4, sunk: 0.4 },
    { kind: 2, x: -1.4, z: -57.6, scale: 0.6, turn: 3.3, sunk: 0.35 },
    // At the foot of the stairs.
    { kind: 1, x: -9.4, z: -61.4, scale: 0.55, turn: 1.9, sunk: 0.3 },
    { kind: 0, x: -4.7, z: -61, scale: 0.45, turn: 4.2, sunk: 0.35 },
    // In the stream.
    { kind: 1, x: 2.2, z: -49.6, scale: 0.36, turn: 2.2, sunk: 0.35 },
    { kind: 0, x: 0.9, z: -40.4, scale: 0.32, turn: 5.2, sunk: 0.35 },
  ],
  river: [
    { kind: 2, x: -17.6, z: -90, scale: 0.7, turn: 0.4, sunk: 0.35 },
    { kind: 0, x: -9.4, z: -86.6, scale: 0.5, turn: 2.8, sunk: 0.35 },
    // Around the ford.
    { kind: 2, x: -9.4, z: -90.2, scale: 0.5, turn: 5.1, sunk: 0.4 },
    { kind: 1, x: -7.8, z: -105.6, scale: 0.6, turn: 1.1, sunk: 0.4 },
    { kind: 0, x: -2.2, z: -102.4, scale: 0.36, turn: 3.9, sunk: 0.4 },
    { kind: 1, x: 1.6, z: -90.4, scale: 0.55, turn: 0.2, sunk: 0.35 },
    { kind: 0, x: 11.8, z: -89.6, scale: 0.5, turn: 4.6, sunk: 0.4 },
    { kind: 2, x: 27.4, z: -87.6, scale: 0.6, turn: 2.4, sunk: 0.35 },
    // At the foot of the stairs, and by the water that comes down beside them.
    { kind: 2, x: 10.9, z: -108.2, scale: 0.6, turn: 1.6, sunk: 0.3 },
    { kind: 0, x: 4.6, z: -110.4, scale: 0.5, turn: 3.1, sunk: 0.35 },
  ],
  islet: [
    { kind: 1, x: 36.6, z: -102, scale: 0.5, turn: 0.9, sunk: 0.35 },
    { kind: 0, x: 48.8, z: -100.6, scale: 0.6, turn: 3.7, sunk: 0.35 },
  ],
  falls: [
    { kind: 2, x: 5.4, z: -121.2, scale: 0.5, turn: 2.7, sunk: 0.35 },
    { kind: 1, x: 13, z: -121.8, scale: 0.6, turn: 0.3, sunk: 0.35 },
    // Around the pool.
    { kind: 0, x: 9.6, z: -148.4, scale: 0.9, turn: 1.4, sunk: 0.3 },
    { kind: 2, x: -9.8, z: -147.6, scale: 0.95, turn: 4, sunk: 0.3 },
    { kind: 1, x: 6.4, z: -136, scale: 0.42, turn: 5.4, sunk: 0.4 },
    { kind: 2, x: -5.8, z: -134.6, scale: 0.5, turn: 2, sunk: 0.4 },
  ],
};

/** Kept open for the eye: no wood grows here by itself. */
export const CLEARINGS: Readonly<Record<WalkedId, readonly Beach[]>> = {
  shore: [],
  path: [
    // The chair looks out over the clouds.
    { x: -23.6, z: -41, radius: 5 },
    { x: -11, z: -44.6, radius: 4 },
  ],
  river: [
    { x: -11.4, z: -87.6, radius: 6 },
    // The stones, from every side somebody can come from.
    { x: 19.6, z: -87, radius: 9 },
    { x: 17.4, z: -98.6, radius: 5.6 },
    { x: 8, z: -106, radius: 4.4 },
  ],
  islet: [
    { x: 42, z: -95, radius: 7 },
    { x: 47.4, z: -91, radius: 4 },
  ],
  falls: [
    { x: 8, z: -142, radius: 6.4 },
    { x: -9, z: -140.6, radius: 4.4 },
  ],
};

/** Where Continue starts in each area, and which way one looks. */
export const SAFE: Readonly<Record<AreaId, Point & { readonly towards: Point }>> = {
  shore: { x: START.x, z: START.z, towards: START.facing },
  path: { x: -8.6, z: -29, towards: { x: -16, z: -38 } },
  river: { x: -7.8, z: -73, towards: { x: -12, z: -84 } },
  falls: { x: 8.4, z: -120.6, towards: { x: 4, z: -150 } },
};

/** The Memory Fragments: where each lies, or how high it's kept. */
export const FRAGMENTS: Readonly<Record<FragmentId, Point & { readonly up: number }>> = {
  boat: { x: 6.8, z: 10, up: 0 },
  // On the seat of the chair.
  letter: { x: -21.2, z: -41, up: 0.5 },
  // On a stone by the stream.
  key: { x: -3.2, z: -55.4, up: 0.46 },
  watch: { x: 45.2, z: -100, up: 0.4 },
  cup: { x: -9.4, z: -140.4, up: 0.34 },
};

/** Things that say something about whoever was here before. */
export const KEEPSAKES = {
  swing: { x: -11, z: -43.4 },
  chair: { x: -21.2, z: -41 },
  ribbons: { x: -8.4, z: -54.4 },
} as const;
export type KeepsakeId = keyof typeof KEEPSAKES;

/** The flat stone above the river's bend, for River Breathing. */
export const MEMORY_POINT = { x: -14.6, z: -87, towards: { x: -4, z: -88 } } as const;
/** The end of the jetty, for Let It Go: one looks down the river from there. */
export const JETTY_SEAT = { x: -0.96, z: -79.74, towards: { x: 2.4, z: -71 } } as const;
/** The place by the pool where the walk ends, facing the great falls. */
export const SEAT = { x: 9, z: -142.4, towards: { x: 0, z: -156 } } as const;
/** Where one can sit down: for each meditation, and for the ending. And which way one looks there. */
export const SEATS = { breathing: MEMORY_POINT, leaf: JETTY_SEAT, ending: SEAT } as const;
export type SeatId = keyof typeof SEATS;

/** The Silent Stones, in the order they speak. */
export const STONES = {
  ripple: { x: 16.2, z: -85.4 },
  leaf: { x: 20.4, z: -83.4 },
  wave: { x: 24.4, z: -85.6 },
} as const;
export type StoneId = keyof typeof STONES;

/** Flowing Light: where it springs up, what turns it on its way, and where it's going. */
export const SPRING = { x: 48.4, z: -90.5 } as const;
export const CRYSTALS = {
  first: { x: 44, z: -90.5 },
  second: { x: 36, z: -98.5 },
  third: { x: 18, z: -98.5 },
} as const;
export type CrystalId = keyof typeof CRYSTALS;
export const ARCH = { x: 8, z: -108.5 } as const;
