/** What stands on the shore and can't be walked through, out of the map (content/river.ts). */
import {
  DRIFTWOOD,
  SHORE_ROCKS,
  SHORE_TREES,
  type Rock,
  type Tree,
  type TreeKind,
} from '../content/river.ts';
import type { Obstacle } from './walk.ts';

/** The trunks' radius at the height of a body, at a scale of 1 (scripts/assets.mjs prints them). */
const TRUNK: Readonly<Record<TreeKind, number>> = {
  oak: 0.85,
  elder: 0.95,
  round: 0.42,
  young: 0.4,
  tall: 0.45,
  pine: 0.36,
  bare: 0.55,
};

export const treeObstacle = ({ kind, x, z, scale }: Tree): Obstacle => ({
  x,
  z,
  radius: TRUNK[kind] * scale,
  top: 40,
});

/** The kit's boulders are about 1.4 m in radius and 2 m high. */
export const rockObstacle = (rock: Rock, ground: number): Obstacle => ({
  x: rock.x,
  z: rock.z,
  radius: 1.3 * rock.scale,
  top: ground + 2 * rock.scale * (1 - rock.sunk),
});

/** A log is a row of circles. */
function logObstacles(ground: (x: number, z: number) => number): Obstacle[] {
  const { from, to, radius } = DRIFTWOOD;
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const count = Math.ceil(length / radius);
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = from.x + ((to.x - from.x) * i) / count;
    const z = from.z + ((to.z - from.z) * i) / count;
    return { x, z, radius, top: ground(x, z) + 2 * radius };
  });
}

export const shoreObstacles = (ground: (x: number, z: number) => number): Obstacle[] => [
  ...SHORE_TREES.map(treeObstacle),
  ...SHORE_ROCKS.map((rock) => rockObstacle(rock, ground(rock.x, rock.z))),
  ...logObstacles(ground),
];
