/**
 * What grows where. The big trees and boulders are placed by hand (content/river.ts); everything
 * smaller is scattered here by seed, so every player walks through the same meadow. Nothing grows
 * on the path, in the water or through a stone.
 */
import {
  ARCH,
  CLEARINGS,
  CRYSTALS,
  MEMORY_POINT,
  SEAT,
  START,
  TREES,
  WALKED,
  WAYS,
  type IslandId,
  type Point,
  type Tree,
  type TreeKind,
  type WalkedId,
} from '../content/river.ts';
import { createNoise, createRng, layered, smoothstep } from './noise.ts';
import { HORSESHOE, createThicket, obstaclesOn, treeObstacle } from './obstacles.ts';
import { atOnce, type Slowly } from './slowly.ts';
import type { Survey, SurveyPoint } from './survey.ts';
import type { Obstacle } from './walk.ts';

export interface Plant {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  /** Which way it's turned, in radians. */
  readonly turn: number;
  /** A number of its own, 0 to 1, to tell it from its neighbours. */
  readonly chance: number;
}

interface Zone {
  readonly survey: Survey;
  readonly seed: string;
  /** How many places are tried. */
  readonly tries: number;
  readonly obstacles?: readonly Obstacle[];
  /** Kept free around an obstacle. */
  readonly clear?: number;
  /** How likely one grows here, and how large. 0 is not at all. */
  readonly grows: (at: SurveyPoint, x: number, z: number, chance: number) => number;
}

/** How many places are tried before a breath: about a millisecond's work. */
const BREATH = 400;

/** Tries places spread evenly over the island, in an order that thins out evenly too. */
function* scattering({
  survey,
  seed,
  tries,
  obstacles = [],
  clear = 0,
  grows,
}: Zone): Slowly<Plant[]> {
  const { around } = createThicket(survey.terrain, obstacles);
  const rng = createRng(`inner-journey/${seed}`);
  const { centre } = survey.terrain.island;
  const reach = Math.max(...survey.reach);
  const plants: Plant[] = [];
  for (let i = 0; i < tries; i += 1) {
    if (i % BREATH === BREATH - 1) yield;
    const angle = rng.next() * Math.PI * 2;
    const away = Math.sqrt(rng.next()) * reach;
    const x = centre.x + Math.cos(angle) * away;
    const z = centre.z + Math.sin(angle) * away;
    const [chance, turn] = [rng.next(), rng.next() * Math.PI * 2];
    const at = survey.at(x, z);
    if (at.out > 0.985) continue;
    if (around(x, z).some((one) => Math.hypot(x - one.x, z - one.z) < one.radius * 0.9 + clear)) {
      continue;
    }
    const scale = grows(at, x, z, chance);
    if (scale > 0) plants.push({ x, y: at.height, z, scale, turn, chance });
  }
  return plants;
}

const scatter = (zone: Zone): Plant[] => atOnce(scattering(zone));

/** How much a place is meadow: 0 on the path, on sand and in the water, 1 in the open. */
export const meadowAt = ({ path, sand, depth }: SurveyPoint): number =>
  Math.max(0, 1 - 1.5 * path) * Math.max(0, 1 - 1.6 * sand) * smoothstep(0.02, -0.12, depth);

/** The blades of grass: `scale` is their height in metres. */
function* grass(survey: Survey, obstacles: readonly Obstacle[], tries: number): Slowly<Plant[]> {
  const patches = createNoise('inner-journey/grass');
  return yield* scattering({
    survey,
    seed: 'grass',
    tries,
    obstacles,
    grows(at, x, z, chance) {
      const meadow = meadowAt(at);
      if (meadow < 0.08 + 0.34 * chance) return 0;
      // Long and short grass in patches, and shorter towards the path and the sand.
      const patch = layered(patches, x / 5, z / 5, 2);
      return (
        (0.17 + 0.36 * smoothstep(0.3, 0.75, patch)) *
        (0.45 + 0.55 * meadow) *
        (0.75 + 0.5 * chance)
      );
    },
  });
}

/** Reeds, in clumps where the bank meets the water. */
function* reeds(survey: Survey, obstacles: readonly Obstacle[], tries: number): Slowly<Plant[]> {
  const clumps = createNoise('inner-journey/reeds');
  return yield* scattering({
    survey,
    seed: 'reeds',
    tries,
    obstacles,
    grows({ depth }, x, z, chance) {
      // None on the wide beach at the end, where the first look goes out over the water.
      if (depth > 0.22 || depth < -0.12 || z > 7) return 0;
      const clump = clumps(x / 1.9, z / 1.9);
      return clump > 0.62 ? (0.75 + 0.75 * chance) * smoothstep(0.62, 0.8, clump) : 0;
    },
  });
}

/** Pebbles, thickest along the water's edge. */
const pebbles = (survey: Survey, obstacles: readonly Obstacle[], tries: number): Slowly<Plant[]> =>
  scattering({
    survey,
    seed: 'pebbles',
    tries,
    obstacles,
    grows({ depth, sand, path }, x, z, chance) {
      const edge = smoothstep(0.35, 0.02, Math.abs(depth + 0.02));
      const likely = Math.max(0.75 * edge, 0.05 * sand, 0.06 * path);
      return chance < likely ? 0.24 + 0.85 * (chance / likely) ** 3 : 0;
    },
  });

/** Ferns, in the shade of trees and against stones. */
function* ferns(survey: Survey, obstacles: readonly Obstacle[], tries: number): Slowly<Plant[]> {
  return yield* scattering({
    survey,
    seed: 'ferns',
    tries,
    obstacles,
    clear: 0.25,
    grows(at, x, z, chance) {
      if (meadowAt(at) < 0.7) return 0;
      const near = Math.min(
        ...obstacles.map((one) => Math.hypot(x - one.x, z - one.z) - one.radius),
      );
      return chance < 0.55 * smoothstep(2.2, 0.4, near) ? 0.13 + 0.12 * (chance / 0.55) : 0;
    },
  });
}

/** Flowers, in drifts over the open meadow. */
function* flowers(survey: Survey, obstacles: readonly Obstacle[], tries: number): Slowly<Plant[]> {
  const drifts = createNoise('inner-journey/flowers');
  return yield* scattering({
    survey,
    seed: 'flowers',
    tries,
    obstacles,
    clear: 0.2,
    grows(at, x, z, chance) {
      const drift = smoothstep(0.6, 0.85, layered(drifts, x / 4, z / 4, 2));
      return meadowAt(at) > 0.6 && chance < drift ? 0.3 + 0.2 * (chance / drift) : 0;
    },
  });
}

/** The flat stones to sit on: nothing grows or lies on them. */
const RESTS = [MEMORY_POINT, SEAT].map(({ x, z }): Obstacle => ({ x, z, radius: 1.3, top: 0 }));
const within = (one: Obstacle, x: number, z: number) =>
  Math.hypot(x - one.x, z - one.z) < one.radius;

/** Flat stones set in the path, one stride apart. */
function steps(survey: Survey): Plant[] {
  const rng = createRng('inner-journey/steps');
  const stones: Plant[] = [];
  for (const path of survey.terrain.paths) {
    for (let along = 3.4; along < path.length - 1; along += 0.86 + 0.26 * rng.next()) {
      const { x, z, dx, dz } = path.at(along);
      const aside = (stones.length % 2 ? 0.16 : -0.16) + 0.2 * (rng.next() - 0.5);
      const [px, pz] = [x - dz * aside, z + dx * aside];
      const at = survey.at(px, pz);
      if (at.sand > 0.55 || at.depth > -0.02 || RESTS.some((one) => within(one, px, pz))) continue;
      stones.push({
        x: px,
        y: at.height,
        z: pz,
        scale: 0.5 + 0.24 * rng.next(),
        turn: rng.next() * Math.PI * 2,
        chance: rng.next(),
      });
    }
  }
  return stones;
}

/** The kinds of tree that grow by themselves, with how common each is. */
const WOODS: readonly TreeKind[] = ['round', 'pine', 'young', 'tall', 'round', 'pine', 'oak'];

/** Metres from a place to a line between two others. */
function fromLine({ x, z }: Point, a: Point, b: Point): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}

/** Where the light flows, once it's turned the right way. */
const LIGHT: readonly Point[] = [...Object.values(CRYSTALS), ARCH];

const isWalked = (id: IslandId): id is WalkedId => WALKED.some((one) => one === id);

/** Places that are kept free of trunks: the ways, the clearings, the light, and the great rock. */
function keptOpen(id: WalkedId): (at: Point) => boolean {
  const clearings = CLEARINGS[id];
  const lines = [
    ...Object.values(WAYS).map(({ line }) => line),
    ...(id === 'river' || id === 'islet' ? [LIGHT] : []),
  ];
  return (at) =>
    clearings.some((one) => Math.hypot(at.x - one.x, at.z - one.z) < one.radius) ||
    lines.some((line) =>
      line.some((point, i) => i > 0 && fromLine(at, line[i - 1] as Point, point) < 2.6),
    ) ||
    (id === 'falls' && Math.hypot(at.x - HORSESHOE.x, at.z - HORSESHOE.z) > HORSESHOE.radius - 2.4);
}

/**
 * The trees that grow by seed on an island beyond the shore. The river's valley stays open, and
 * so does the line of sight from the start to the great falls: the whole walk aims at them.
 */
export function woods(survey: Survey, tries: number): Tree[] {
  const { river, paths, island } = survey.terrain;
  const { id } = island;
  const groves = createNoise(`inner-journey/${id}/groves`);
  const own = isWalked(id) ? TREES[id] : [];
  const open = isWalked(id) ? keptOpen(id) : () => false;
  const trees: Tree[] = [];
  const far = START.facing;
  for (const plant of scatter({
    survey,
    seed: `${id}/woods`,
    tries,
    grows(at, x, z, chance) {
      if (at.out > 0.93 || meadowAt(at) < 0.6) return 0;
      if (river) {
        const { distance, place } = river.nearest(x, z);
        if (distance < place.half + 2.6) return 0;
      }
      if (open({ x, z }) || paths.some((path) => path.nearest(x, z).distance < 2.2)) return 0;
      const sight = START.x + ((far.x - START.x) * (START.z - z)) / (START.z - far.z);
      if (Math.abs(x - sight) < 3.4 + 0.012 * (START.z - z)) return 0;
      const grove = groves(x / 9, z / 9);
      return chance < 0.25 + 0.75 * smoothstep(0.3, 0.7, grove) ? 1 : 0;
    },
  })) {
    const near = (tree: Tree) => Math.hypot(tree.x - plant.x, tree.z - plant.z);
    if (trees.some((tree) => near(tree) < 2.7) || own.some((tree) => near(tree) < 4.2)) continue;
    const kind = WOODS[Math.floor(plant.turn * 97) % WOODS.length] ?? 'round';
    // The branches of a pine begin at the height of the eyes.
    if (kind === 'pine' && paths.some((path) => path.nearest(plant.x, plant.z).distance < 4.2)) {
      continue;
    }
    const scale = (kind === 'oak' ? 0.5 : 0.85) * (0.8 + 0.5 * ((plant.turn * 31) % 1));
    trees.push({ kind, x: plant.x, z: plant.z, scale, turn: plant.turn });
  }
  return trees;
}

/** Bushes, along the edge of the island and at the feet of trees. They can't be walked through. */
function bushes(survey: Survey, obstacles: readonly Obstacle[], tries: number): Plant[] {
  const { river, paths } = survey.terrain;
  const kept: Plant[] = [];
  for (const plant of scatter({
    survey,
    seed: 'bushes',
    tries,
    obstacles,
    clear: 0.35,
    grows(at, x, z, chance) {
      if (meadowAt(at) < 0.85 || at.out > 0.965) return 0;
      // The view up and down the river stays open, and so does the way along the path.
      if (river && river.nearest(x, z).distance < river.nearest(x, z).place.half + 3.4) return 0;
      if (paths.some((path) => path.nearest(x, z).distance < 2.4)) return 0;
      const trunk = Math.min(...obstacles.map((one) => Math.hypot(x - one.x, z - one.z)));
      const likely = Math.max(smoothstep(0.84, 0.93, at.out), 0.5 * smoothstep(2.6, 1.4, trunk));
      return chance < likely ? 0.5 + 0.42 * (chance / likely) : 0;
    },
  })) {
    if (kept.every((one) => Math.hypot(one.x - plant.x, one.z - plant.z) > 1.5)) kept.push(plant);
  }
  return kept;
}

/** Where the ways go over an edge. */
const STAIRWAYS = Object.values(WAYS).map(({ line }) => [line.at(-2)!, line.at(-1)!] as const);

/**
 * Boulders in the island's side, just under its edge, so the cliff isn't one smooth wall. They're
 * `grow` times as large on the islands that are only seen from far away.
 */
export function rimStones(survey: Survey, count: number, grow = 1): Plant[] {
  const { terrain, reach } = survey;
  const { centre, id } = terrain.island;
  const rng = createRng(`inner-journey/${id}/rim`);
  const stones: Plant[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = ((i + 0.8 * rng.next()) / count) * Math.PI * 2;
    const [chance, down, turn] = [rng.next(), rng.next(), rng.next() * Math.PI * 2];
    const edge = reach[Math.round((angle / (Math.PI * 2)) * reach.length) % reach.length] as number;
    const x = centre.x + Math.cos(angle) * edge;
    const z = centre.z + Math.sin(angle) * edge;
    const { height, depth } = survey.at(x, z);
    const own = 0.45 + 0.75 * chance;
    const scale = own * grow;
    // The river needs its way over the edge, and nothing stands in front of its fall.
    const near = terrain.river?.nearest(x, z);
    if (depth > -0.25 || (near && near.distance < near.place.half + 1.3 * scale)) continue;
    // Neither does the walk, where a way comes up over the edge.
    if (STAIRWAYS.some((line) => fromLine({ x, z }, ...line) < 1.4 * scale + 1.3)) continue;
    stones.push({ x, y: height - 1.5 * own - 1.6 * down * down, z, scale, turn, chance });
  }
  return stones;
}

/** What can't be walked through on an island: what stands there, and what grows. */
export interface Standing {
  readonly bushes: readonly Plant[];
  readonly obstacles: readonly Obstacle[];
}

/** The woods are given: they're the same trees whether the island is far away or underfoot. */
export function standing(id: WalkedId, survey: Survey, trees: readonly Tree[]): Standing {
  const { terrain } = survey;
  const fixed = [...obstaclesOn(id, (x, z) => terrain.height(x, z)), ...trees.map(treeObstacle)];
  const open = keptOpen(id);
  const shrubs = bushes(survey, fixed, 900)
    .filter((one) => id === 'shore' || !open(one))
    // Where the feet are, not where the survey guesses between two of its places.
    .map((one) => ({ ...one, y: terrain.height(one.x, one.z) }));
  return {
    bushes: shrubs,
    obstacles: [
      ...fixed,
      // The camera goes through leaves: they fade in front of it.
      ...shrubs.map(({ x, y, z, scale }): Obstacle => ({ x, z, radius: 0.75 * scale, top: y })),
    ],
  };
}

/** The small things of an island: nothing here is ever in the way. */
export interface Undergrowth {
  readonly grass: readonly Plant[];
  readonly reeds: readonly Plant[];
  readonly flowers: readonly Plant[];
  readonly ferns: readonly Plant[];
  readonly pebbles: readonly Plant[];
  readonly steps: readonly Plant[];
}

/** The shore's size, as half its width times half its length: the others get as many tries for theirs. */
const SHORE = 24 * 24.5;

/** What grows on an island between the things that stand there. It takes a third of a second. */
export function* undergrowth(survey: Survey, standing_: readonly Obstacle[]): Slowly<Undergrowth> {
  const obstacles = [...standing_, ...RESTS];
  const { half } = survey.terrain.island;
  const part = (half.x * half.z) / SHORE;
  const tries = (count: number) => Math.round(count * part);
  return {
    grass: yield* grass(survey, obstacles, tries(56000)),
    reeds: yield* reeds(survey, obstacles, tries(9000)),
    flowers: yield* flowers(survey, obstacles, tries(5200)),
    ferns: yield* ferns(survey, obstacles, tries(1500)),
    pebbles: yield* pebbles(survey, RESTS, tries(5200)),
    steps: steps(survey),
  };
}
