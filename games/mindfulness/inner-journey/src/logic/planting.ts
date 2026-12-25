/**
 * What grows where. The big trees and boulders are placed by hand (content/river.ts); everything
 * smaller is scattered here by seed, so every player walks through the same meadow. Nothing grows
 * on the path, in the water or through a stone.
 */
import { START, type Tree, type TreeKind } from '../content/river.ts';
import { createNoise, createRng, layered, smoothstep } from './noise.ts';
import { shoreObstacles } from './obstacles.ts';
import type { Survey, SurveyPoint } from './survey.ts';
import type { Land, Obstacle } from './walk.ts';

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

/** Tries places spread evenly over the island, in an order that thins out evenly too. */
export function scatter({ survey, seed, tries, obstacles = [], clear = 0, grows }: Zone): Plant[] {
  const rng = createRng(`inner-journey/${seed}`);
  const { centre } = survey.terrain.island;
  const reach = Math.max(...survey.reach);
  const plants: Plant[] = [];
  for (let i = 0; i < tries; i += 1) {
    const angle = rng.next() * Math.PI * 2;
    const away = Math.sqrt(rng.next()) * reach;
    const x = centre.x + Math.cos(angle) * away;
    const z = centre.z + Math.sin(angle) * away;
    const [chance, turn] = [rng.next(), rng.next() * Math.PI * 2];
    const at = survey.at(x, z);
    if (at.out > 0.985) continue;
    if (obstacles.some((one) => Math.hypot(x - one.x, z - one.z) < one.radius * 0.9 + clear)) {
      continue;
    }
    const scale = grows(at, x, z, chance);
    if (scale > 0) plants.push({ x, y: at.height, z, scale, turn, chance });
  }
  return plants;
}

/** How much a place is meadow: 0 on the path, on sand and in the water, 1 in the open. */
export const meadowAt = ({ path, sand, depth }: SurveyPoint): number =>
  Math.max(0, 1 - 1.5 * path) * Math.max(0, 1 - 1.6 * sand) * smoothstep(0.02, -0.12, depth);

/** The blades of grass: `scale` is their height in metres. */
export function grass(survey: Survey, obstacles: readonly Obstacle[], tries: number): Plant[] {
  const patches = createNoise('inner-journey/grass');
  return scatter({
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
export function reeds(survey: Survey, obstacles: readonly Obstacle[], tries: number): Plant[] {
  const clumps = createNoise('inner-journey/reeds');
  return scatter({
    survey,
    seed: 'reeds',
    tries,
    obstacles,
    grows({ depth }, x, z, chance) {
      if (depth > 0.22 || depth < -0.12 || z > 7) return 0;
      const clump = clumps(x / 1.9, z / 1.9);
      return clump > 0.62 ? (0.75 + 0.75 * chance) * smoothstep(0.62, 0.8, clump) : 0;
    },
  });
}

/** Pebbles, thickest along the water's edge. */
export const pebbles = (survey: Survey, tries: number): Plant[] =>
  scatter({
    survey,
    seed: 'pebbles',
    tries,
    grows({ depth, sand, path }, x, z, chance) {
      const edge = smoothstep(0.35, 0.02, Math.abs(depth + 0.02));
      const likely = Math.max(0.75 * edge, 0.05 * sand, 0.06 * path);
      return chance < likely ? 0.24 + 0.85 * (chance / likely) ** 3 : 0;
    },
  });

/** Ferns, in the shade of trees and against stones. */
export function ferns(survey: Survey, obstacles: readonly Obstacle[], tries: number): Plant[] {
  return scatter({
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
export function flowers(survey: Survey, obstacles: readonly Obstacle[], tries: number): Plant[] {
  const drifts = createNoise('inner-journey/flowers');
  return scatter({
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

/** Flat stones set in the path, one stride apart. */
export function steps(survey: Survey): Plant[] {
  const { path } = survey.terrain;
  if (!path) return [];
  const rng = createRng('inner-journey/steps');
  const stones: Plant[] = [];
  for (let along = 3.4; along < path.length - 1; along += 0.86 + 0.26 * rng.next()) {
    const { x, z, dx, dz } = path.at(along);
    const aside = (stones.length % 2 ? 0.16 : -0.16) + 0.2 * (rng.next() - 0.5);
    const [px, pz] = [x - dz * aside, z + dx * aside];
    const at = survey.at(px, pz);
    if (at.sand > 0.55) continue;
    stones.push({
      x: px,
      y: at.height,
      z: pz,
      scale: 0.5 + 0.24 * rng.next(),
      turn: rng.next() * Math.PI * 2,
      chance: rng.next(),
    });
  }
  return stones;
}

/** The kinds of tree on an island that's seen from far away, with how common each is. */
const WOODS: readonly TreeKind[] = ['round', 'pine', 'young', 'tall', 'round', 'pine', 'oak'];

/**
 * Trees on the islands further up. The river's valley stays open, and so does the line of sight
 * from the start to the great falls: the whole walk aims at them.
 */
export function woods(survey: Survey, tries: number): Tree[] {
  const { river, island } = survey.terrain;
  const groves = createNoise(`inner-journey/${island.id}/groves`);
  const trees: Tree[] = [];
  const far = START.facing;
  for (const plant of scatter({
    survey,
    seed: `${island.id}/woods`,
    tries,
    grows(at, x, z, chance) {
      if (at.out > 0.93 || meadowAt(at) < 0.6) return 0;
      if (river) {
        const { distance, place } = river.nearest(x, z);
        if (distance < place.half + 2.6) return 0;
      }
      const sight = START.x + ((far.x - START.x) * (START.z - z)) / (START.z - far.z);
      if (Math.abs(x - sight) < 3.4 + 0.012 * (START.z - z)) return 0;
      const grove = groves(x / 9, z / 9);
      return chance < 0.25 + 0.75 * smoothstep(0.3, 0.7, grove) ? 1 : 0;
    },
  })) {
    if (trees.some((tree) => Math.hypot(tree.x - plant.x, tree.z - plant.z) < 2.7)) continue;
    const kind = WOODS[Math.floor(plant.turn * 97) % WOODS.length] ?? 'round';
    const scale = (kind === 'oak' ? 0.5 : 0.85) * (0.8 + 0.5 * ((plant.turn * 31) % 1));
    trees.push({ kind, x: plant.x, z: plant.z, scale, turn: plant.turn });
  }
  return trees;
}

/** Bushes, along the edge of the island and at the feet of trees. They can't be walked through. */
export function bushes(survey: Survey, obstacles: readonly Obstacle[], tries: number): Plant[] {
  const { river, path } = survey.terrain;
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
      if (path && path.nearest(x, z).distance < 2.4) return 0;
      const trunk = Math.min(...obstacles.map((one) => Math.hypot(x - one.x, z - one.z)));
      const likely = Math.max(smoothstep(0.84, 0.93, at.out), 0.5 * smoothstep(2.6, 1.4, trunk));
      return chance < likely ? 0.5 + 0.42 * (chance / likely) : 0;
    },
  })) {
    if (kept.every((one) => Math.hypot(one.x - plant.x, one.z - plant.z) > 1.5)) kept.push(plant);
  }
  return kept;
}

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
    stones.push({ x, y: height - 1.5 * own - 1.6 * down * down, z, scale, turn, chance });
  }
  return stones;
}

/** Everything on the shore, and what of it can't be walked through. */
export interface Shore {
  readonly land: Land;
  readonly grass: readonly Plant[];
  readonly reeds: readonly Plant[];
  readonly flowers: readonly Plant[];
  readonly ferns: readonly Plant[];
  readonly bushes: readonly Plant[];
  readonly pebbles: readonly Plant[];
  readonly steps: readonly Plant[];
  readonly rim: readonly Plant[];
}

export function plantShore(survey: Survey): Shore {
  const { terrain } = survey;
  const fixed = shoreObstacles((x, z) => terrain.height(x, z));
  const shrubs = bushes(survey, fixed, 900);
  const obstacles = [
    ...fixed,
    // The camera goes through leaves: they fade in front of it.
    ...shrubs.map(({ x, y, z, scale }): Obstacle => ({ x, z, radius: 0.75 * scale, top: y })),
  ];
  return {
    land: { terrain, obstacles },
    grass: grass(survey, obstacles, 56000),
    reeds: reeds(survey, obstacles, 9000),
    flowers: flowers(survey, obstacles, 5200),
    ferns: ferns(survey, obstacles, 1500),
    bushes: shrubs,
    pebbles: pebbles(survey, 5200),
    steps: steps(survey),
    rim: rimStones(survey, 74),
  };
}
