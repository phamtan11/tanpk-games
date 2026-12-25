/**
 * All the land there is, and everything on it that stands in the way: the map (content/river.ts)
 * with its woods and bushes grown. The walk, the camera, the tests and the 3D world all use this
 * one, so nobody bumps into something that isn't seen, or sees something they can walk through.
 */
import type { GateId } from '../content/ids.ts';
import {
  ISLANDS,
  TREES,
  WALKED,
  type IslandId,
  type Tree,
  type WalkedId,
} from '../content/river.ts';
import { createThicket, type Thicket } from './obstacles.ts';
import { standing, woods, type Standing } from './planting.ts';
import { createSurvey, type Detail, type Survey } from './survey.ts';
import { createTerrain, type Terrain } from './terrain.ts';
import { createValley, type Valley } from './valley.ts';

/** How closely an island is measured, seen from far away and stood on. */
export const FROM_AFAR: Detail = { around: 96, rings: 26 };
export const CLOSE_BY: Detail = { around: 264, rings: 70 };

/** How many places for a tree are tried on each island. The shore's are all placed by hand. */
const PLACES: Readonly<Record<IslandId, number>> = {
  shore: 0,
  path: 420,
  river: 420,
  islet: 90,
  falls: 420,
  below: 110,
  beyond: 200,
};

export interface Landscape {
  readonly terrains: Readonly<Record<IslandId, Terrain>>;
  /** Every island as it's seen from afar, and the shore, where everybody begins, close by. */
  readonly surveys: Readonly<Record<IslandId, Survey>>;
  readonly shore: Survey;
  /** All the trees of an island: the ones placed by hand first. */
  readonly trees: Readonly<Record<IslandId, readonly Tree[]>>;
  readonly standing: Readonly<Record<WalkedId, Standing>>;
  readonly valley: Valley;
  /** The valley, with all that stands in the way. */
  readonly land: Thicket;
}

const each = <K extends string, T>(ids: readonly K[], make: (id: K) => T) =>
  Object.fromEntries(ids.map((id) => [id, make(id)])) as Record<K, T>;

/** `isOpen` is asked again at every step, so a gate opens the moment it says so. */
export function createLandscape(isOpen: (gate: GateId) => boolean): Landscape {
  const ids = Object.keys(ISLANDS) as IslandId[];
  const terrains = each(ids, (id) => createTerrain(ISLANDS[id]));
  const surveys = each(ids, (id) => createSurvey(terrains[id], FROM_AFAR));
  const shore = createSurvey(terrains.shore, CLOSE_BY);
  const grown = each(ids, (id) => (PLACES[id] > 0 ? woods(surveys[id], PLACES[id]) : []));
  const valley = createValley(terrains, isOpen);
  const land = createThicket(valley);
  const stands = each(WALKED, (id) => {
    const all = standing(id, id === 'shore' ? shore : surveys[id], grown[id]);
    land.add(all.obstacles);
    return all;
  });
  return {
    terrains,
    surveys,
    shore,
    trees: each(ids, (id) => [...(id in TREES ? TREES[id as WalkedId] : []), ...grown[id]]),
    standing: stands,
    valley,
    land,
  };
}
