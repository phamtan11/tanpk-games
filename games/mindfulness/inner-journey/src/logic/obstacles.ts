/** What stands in the way and can't be walked through, out of the map (content/river.ts). */
import {
  ARCH,
  CRYSTALS,
  DRIFTWOOD,
  FRAGMENTS,
  GREAT_FALLS,
  KEEPSAKES,
  ROCKS,
  SPRING,
  STONES,
  TREES,
  type Rock,
  type Tree,
  type TreeKind,
  type WalkedId,
} from '../content/river.ts';
import type { Footing, Land, Obstacle } from './walk.ts';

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

type Height = (x: number, z: number) => number;

export const treeObstacle = ({ kind, x, z, scale }: Tree): Obstacle => ({
  x,
  z,
  radius: TRUNK[kind] * scale,
  top: 60,
});

/** The kit's boulders are about 1.4 m in radius and 2 m high. */
export const rockObstacle = (rock: Rock, ground: number): Obstacle => ({
  x: rock.x,
  z: rock.z,
  radius: 1.3 * rock.scale,
  top: ground + 2 * rock.scale * (1 - rock.sunk),
});

/** A log is a row of circles. */
function logObstacles(ground: Height): Obstacle[] {
  const { from, to, radius } = DRIFTWOOD;
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const count = Math.ceil(length / radius);
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = from.x + ((to.x - from.x) * i) / count;
    const z = from.z + ((to.z - from.z) * i) / count;
    return { x, z, radius, top: ground(x, z) + 2 * radius };
  });
}

/** The horseshoe of rock that the great falls come over (world/falls.ts). */
export const HORSESHOE = {
  x: GREAT_FALLS.x,
  z: GREAT_FALLS.z + 18,
  radius: 21,
  /** How far it goes round on each side, from the north. */
  reach: 2.05,
} as const;

function cliff(): Obstacle[] {
  const { x, z, radius, reach } = HORSESHOE;
  const count = 26;
  return Array.from({ length: count + 1 }, (_, i) => {
    const angle = reach * ((2 * i) / count - 1);
    const out = radius + 3;
    return { x: x + Math.sin(angle) * out, z: z - Math.cos(angle) * out, radius: 4.6, top: 60 };
  });
}

/** How far to each side of its middle the arch's feet stand, and how thick they are. */
export const ARCH_FEET = { aside: 1.55, radius: 0.42 } as const;
/** The Silent Stones' size, and the crystals' stands'. */
export const STONE_RADIUS = 0.5;
export const STAND_RADIUS = 0.42;

/** What was put up by hand, on each island. */
function built(id: WalkedId, ground: Height): Obstacle[] {
  const round = ({ x, z }: { x: number; z: number }, radius: number, high: number): Obstacle => ({
    x,
    z,
    radius,
    top: ground(x, z) + high,
  });
  switch (id) {
    case 'shore':
      return logObstacles(ground);
    case 'path':
      return [round(KEEPSAKES.chair, 0.36, 1), round(FRAGMENTS.key, 0.34, 0.5)];
    case 'river':
      return [
        ...Object.values(STONES).map((stone) => round(stone, STONE_RADIUS, 2.2)),
        round(CRYSTALS.third, STAND_RADIUS, 1.6),
        ...[-1, 1].map((side) =>
          round({ x: ARCH.x + side * ARCH_FEET.aside, z: ARCH.z }, ARCH_FEET.radius, 3.4),
        ),
      ];
    case 'islet':
      return [
        round(CRYSTALS.first, STAND_RADIUS, 1.6),
        round(CRYSTALS.second, STAND_RADIUS, 1.6),
        round(SPRING, 0.7, 0.8),
        round(FRAGMENTS.watch, 0.34, 0.45),
      ];
    case 'falls':
      return [...cliff(), round(FRAGMENTS.cup, 0.34, 0.4)];
  }
}

/** Everything on an island that doesn't grow by seed. */
export const obstaclesOn = (id: WalkedId, ground: Height): Obstacle[] => [
  ...TREES[id].map(treeObstacle),
  ...ROCKS[id].map((rock) => rockObstacle(rock, ground(rock.x, rock.z))),
  ...built(id, ground),
];

/** The side of a square that keeps its own list, and how far past an obstacle anybody asks. */
const SQUARE = 5;
const MARGIN = 0.8;

export interface Thicket extends Land {
  add(obstacles: readonly Obstacle[]): void;
}

/** Land with things standing on it, that only looks at those close by. */
export function createThicket(terrain: Footing, obstacles: readonly Obstacle[] = []): Thicket {
  const squares = new Map<string, Obstacle[]>();
  const none: readonly Obstacle[] = [];
  const thicket: Thicket = {
    terrain,
    around: (x, z) => squares.get(`${Math.floor(x / SQUARE)} ${Math.floor(z / SQUARE)}`) ?? none,
    add(more) {
      for (const one of more) {
        const out = one.radius + MARGIN;
        for (let i = Math.floor((one.x - out) / SQUARE); i * SQUARE <= one.x + out; i += 1) {
          for (let j = Math.floor((one.z - out) / SQUARE); j * SQUARE <= one.z + out; j += 1) {
            const key = `${i} ${j}`;
            const square = squares.get(key);
            if (square) square.push(one);
            else squares.set(key, [one]);
          }
        }
      }
    },
  };
  thicket.add(obstacles);
  return thicket;
}
