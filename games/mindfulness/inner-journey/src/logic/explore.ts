/**
 * The walk as the player changes it: what they can use now, and what comes of it. The session
 * keeps it, saves the chapter in it, and hands it to the world to show
 * (docs/inner-journey/game-design.md, "Interactions").
 */
import {
  GATE_IDS,
  type AreaId,
  type FragmentId,
  type GateId,
  type LineId,
} from '../content/ids.ts';
import {
  CRYSTALS,
  FRAGMENTS,
  KEEPSAKES,
  SAFE,
  SEATS,
  STONES,
  WAYS,
  type CrystalId,
  type KeepsakeId,
  type SeatId,
  type StoneId,
} from '../content/river.ts';
import { mistLifted, openGates } from './gates.ts';
import { SOLVED, UNTURNED, flowing, turnOn, type Turns } from './light.ts';
import { SEAT_REACH, type Thing } from './nearby.ts';
import { STAND_RADIUS, STONE_RADIUS } from './obstacles.ts';
import type { Chapter } from './save.ts';
import { facing } from './seat.ts';
import { DARK, LIT, touch, type Stones, type Touch } from './stones.ts';

/** Whatever can be used, by its kind and its name. */
export type ThingId =
  | `fragment-${FragmentId}`
  | `stone-${StoneId}`
  | `crystal-${CrystalId}`
  | `keepsake-${KeepsakeId}`
  | `gate-${GateId}`
  | `seat-${SeatId}`;

export interface Usable extends Thing {
  readonly id: ThingId;
}

export interface Trail {
  readonly chapter: Chapter;
  /** How the puzzles stand now. Only that they're solved is saved. */
  readonly stones: Stones;
  readonly turns: Turns;
}

/** The walk as it goes on from a save: a solved puzzle is still solved. */
export const trailOf = (chapter: Chapter): Trail => ({
  chapter,
  stones: chapter.stones ? LIT : DARK,
  turns: chapter.light ? SOLVED : UNTURNED,
});

const all = <K extends string, I extends ThingId>(
  places: Readonly<Record<K, { readonly x: number; readonly z: number }>>,
  id: (key: K) => I,
  radius = 0,
): Usable[] =>
  (Object.keys(places) as K[]).map((key) => ({
    id: id(key),
    x: places[key].x,
    z: places[key].z,
    radius,
  }));

const MEMORIES = all(FRAGMENTS, (id) => `fragment-${id}` as const);
const SPEAKERS = all(STONES, (id) => `stone-${id}` as const, STONE_RADIUS);
const TURNERS = all(CRYSTALS, (id) => `crystal-${id}` as const, STAND_RADIUS);
const LEFT = all(KEEPSAKES, (id) => `keepsake-${id}` as const);
/** Someone can always sit down, and never has to. */
const RESTS = all(SEATS, (id) => `seat-${id}` as const).map((one) => ({
  ...one,
  dry: true,
  reach: SEAT_REACH,
}));

/** Where each way begins. While it's closed one can look at it, and see what it waits for. */
const CLOSED = GATE_IDS.map((id): Usable & { readonly gate: GateId } => {
  const { x, z } = WAYS[id].line[0]!;
  return { id: `gate-${id}`, gate: id, x, z };
});

/** What can be used now. A puzzle that's solved is at rest. */
export function usable({ chapter }: Trail): readonly Usable[] {
  const open = openGates(chapter);
  return [
    ...MEMORIES.filter(({ id }) => !chapter.fragments.some((one) => `fragment-${one.id}` === id)),
    ...(chapter.stones ? [] : SPEAKERS),
    ...(chapter.light ? [] : TURNERS),
    ...LEFT,
    ...RESTS,
    ...CLOSED.filter(({ gate }) => !open.includes(gate)),
  ];
}

/** What came of using something. */
export type Did =
  | { readonly kind: 'found'; readonly id: FragmentId }
  | { readonly kind: 'touched'; readonly id: StoneId; readonly touch: Touch }
  | {
      readonly kind: 'turned';
      readonly id: CrystalId;
      /** How many crystals have light now. */
      readonly lit: number;
      readonly solved: boolean;
    }
  | { readonly kind: 'looked'; readonly id: KeepsakeId }
  /** Sat down there: for the meditation of that place, or for the ending. */
  | { readonly kind: 'sat'; readonly id: SeatId }
  /** At a way that's still closed. */
  | { readonly kind: 'waits'; readonly id: GateId };

export interface Used {
  readonly trail: Trail;
  readonly did: Did;
}

/** The part of a thing's id after its kind. */
const nameOf = (thing: ThingId): string => thing.slice(thing.indexOf('-') + 1);

/** Uses something. Nothing happens if it can't be used now. */
export function use(trail: Trail, thing: ThingId, now = new Date()): Used | undefined {
  if (!usable(trail).some(({ id }) => id === thing)) return undefined;
  const { chapter } = trail;
  if (thing.startsWith('fragment-')) {
    const id = nameOf(thing) as FragmentId;
    const fragments = [...chapter.fragments, { id, on: now.toISOString() }];
    return { trail: { ...trail, chapter: { ...chapter, fragments } }, did: { kind: 'found', id } };
  }
  if (thing.startsWith('stone-')) {
    const id = nameOf(thing) as StoneId;
    const { stones, did } = touch(trail.stones, id);
    const solved = did === 'solved';
    return {
      trail: { ...trail, stones, chapter: solved ? { ...chapter, stones: true } : chapter },
      did: { kind: 'touched', id, touch: did },
    };
  }
  if (thing.startsWith('crystal-')) {
    const id = nameOf(thing) as CrystalId;
    const turns = turnOn(trail.turns, id);
    const { lit, solved } = flowing(turns);
    return {
      trail: { ...trail, turns, chapter: solved ? { ...chapter, light: true } : chapter },
      did: { kind: 'turned', id, lit: lit.length, solved },
    };
  }
  if (thing.startsWith('gate-')) {
    return { trail, did: { kind: 'waits', id: nameOf(thing) as GateId } };
  }
  if (thing.startsWith('seat-')) {
    return { trail, did: { kind: 'sat', id: nameOf(thing) as SeatId } };
  }
  return { trail, did: { kind: 'looked', id: nameOf(thing) as KeepsakeId } };
}

/** The walk has come to an area: Continue starts here from now on. */
export function arrive(trail: Trail, area: AreaId): Trail {
  const { chapter } = trail;
  const visited = chapter.visited.includes(area) ? chapter.visited : [...chapter.visited, area];
  if (area === chapter.area && visited === chapter.visited) return trail;
  return { ...trail, chapter: { ...chapter, area, visited } };
}

/** They sat down at the end of the walk. It only ends once, however often they come back to sit. */
export function finish(trail: Trail, now = new Date()): Trail {
  const { chapter } = trail;
  if (chapter.finished) return trail;
  return { ...trail, chapter: { ...chapter, finished: now.toISOString() } };
}

/** The Guide has said a line. It never says it again. */
export function hear(trail: Trail, line: LineId): Trail {
  const { chapter } = trail;
  if (chapter.lines.includes(line)) return trail;
  return { ...trail, chapter: { ...chapter, lines: [...chapter.lines, line] } };
}

/** What the world shows of the walk. */
export interface Shown {
  readonly found: readonly FragmentId[];
  /** The one in the player's hands, while its card is open. */
  readonly held?: FragmentId;
  readonly gates: readonly GateId[];
  /** How far the mist on the stairs has lifted, 0 to 1. */
  readonly lifted: number;
  readonly stones: Stones;
  readonly turns: Turns;
  readonly heard: readonly LineId[];
  /** What can be used now. */
  readonly things: readonly Usable[];
}

/**
 * What the world shows now. While a fragment is `held`, what it opens is still closed: the player
 * is looking at the card, and should see it open afterwards.
 */
export const shownOf = (trail: Trail, held?: FragmentId): Shown => {
  const { chapter, stones, turns } = trail;
  const before = { ...chapter, fragments: chapter.fragments.filter(({ id }) => id !== held) };
  return {
    found: chapter.fragments.map(({ id }) => id),
    ...(held ? { held } : {}),
    gates: openGates(before),
    lifted: mistLifted(before),
    stones,
    turns,
    heard: chapter.lines,
    things: usable(trail),
  };
};

/** Where Continue starts, and which way the Wanderer faces there. */
export const startOf = ({ chapter }: Trail) => {
  const { x, z, towards } = SAFE[chapter.area];
  return { x, z, facing: facing({ x, z }, towards) };
};
