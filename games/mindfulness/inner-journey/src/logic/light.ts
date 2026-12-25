/**
 * Flowing Light: a spring, three crystals and the arch. Each crystal passes on the light that
 * reaches it, the way it's turned, in eighths of a circle. No turn is a mistake: turning on goes
 * all the way round.
 */
import { ARCH, CRYSTALS, SPRING, type CrystalId, type Point } from '../content/river.ts';

export const CRYSTAL_IDS = Object.keys(CRYSTALS) as readonly CrystalId[];

/** In eighths of a circle, clockwise seen from above. 0 is north. */
export type Eighth = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Turns = Readonly<Record<CrystalId, Eighth>>;

/** How they stand before anyone has touched them. */
export const UNTURNED: Turns = { first: 4, second: 3, third: 2 };

const EIGHTH = Math.PI / 4;
/** How far a beam goes when it meets nothing. */
export const REACH = 14;

/** The way an eighth points: x is east and z is south. */
export const pointing = (turn: Eighth): Point => ({
  x: Math.round(Math.sin(turn * EIGHTH) * 1e9) / 1e9 + 0,
  z: Math.round(-Math.cos(turn * EIGHTH) * 1e9) / 1e9 + 0,
});

export const turnOn = (turns: Turns, id: CrystalId): Turns => ({
  ...turns,
  [id]: ((turns[id] + 1) % 8) as Eighth,
});

/** What each crystal should reach: the next one, and at last the arch. */
const nextOf = (id: CrystalId): Point => {
  const next = CRYSTAL_IDS[CRYSTAL_IDS.indexOf(id) + 1];
  return next ? CRYSTALS[next] : ARCH;
};

/** Whether a line from one place, in a direction, goes through another. */
const meets = (from: Point, way: Point, to: Point): boolean => {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const off = Math.abs(dx * way.z - dz * way.x);
  return dx * way.x + dz * way.z > 0 && off < 0.3;
};

export interface Beam {
  readonly from: Point;
  readonly to: Point;
  /** It arrives at something. If not, it fades into the air. */
  readonly arrives: boolean;
}

export interface Flowing {
  /** The spring's own beam first, then one for every crystal with light in it. */
  readonly beams: readonly Beam[];
  /** The crystals that have light. */
  readonly lit: readonly CrystalId[];
  readonly solved: boolean;
}

/** Follows the light from its spring as far as it gets. */
export function flowing(turns: Turns): Flowing {
  const first = CRYSTAL_IDS[0]!;
  const beams: Beam[] = [{ from: SPRING, to: CRYSTALS[first], arrives: true }];
  const lit: CrystalId[] = [];
  let at: CrystalId | undefined = first;
  while (at) {
    lit.push(at);
    const from: Point = CRYSTALS[at];
    const way = pointing(turns[at]);
    const target = nextOf(at);
    if (!meets(from, way, target)) {
      const to = { x: from.x + way.x * REACH, z: from.z + way.z * REACH };
      beams.push({ from, to, arrives: false });
      return { beams, lit, solved: false };
    }
    beams.push({ from, to: target, arrives: true });
    at = CRYSTAL_IDS[lit.length];
  }
  return { beams, lit, solved: true };
}

/** The turns that carry the light all the way. */
export const SOLVED: Turns = Object.fromEntries(
  CRYSTAL_IDS.map((id) => {
    const eighths = [0, 1, 2, 3, 4, 5, 6, 7] as const;
    return [id, eighths.find((turn) => meets(CRYSTALS[id], pointing(turn), nextOf(id))) ?? 0];
  }),
) as Record<CrystalId, Eighth>;

/** The first crystal that sends the light the wrong way, for the Guide to rest on. */
export const astray = (turns: Turns): CrystalId | undefined => {
  const { lit, solved } = flowing(turns);
  return solved ? undefined : lit.at(-1);
};
