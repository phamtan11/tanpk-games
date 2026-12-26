/**
 * The whole walk as one piece of land: the islands, and the ways between them that are open. An
 * island lies above the ones downstream of it, so where two meet, the higher one is a cliff for
 * the lower, and only a way leads up. The walk and the camera read it like any other land.
 */
import type { GateId } from '../content/ids.ts';
import {
  FORD,
  WALKED,
  WAYS,
  type Deck,
  type WalkedId,
  type Way,
  type WayId,
} from '../content/river.ts';
import { createCourse, type Course } from './course.ts';
import { smoothstep } from './noise.ts';
import type { Ground, Terrain } from './terrain.ts';
import { BODY, EDGE, WADE, type Footing } from './walk.ts';

export type Terrains = Readonly<Record<WalkedId, Terrain>>;

/** A way as it's built: its line, and how high it is after so many metres. */
export interface Built {
  readonly id: WayId;
  readonly way: Way;
  readonly line: Course<never>;
  /** Where it stands clear of the ground, along it: from here to there, nobody gets on or off. */
  readonly from: number;
  readonly to: number;
  /** Where it has come all the way up. */
  readonly top: number;
  height(along: number): number;
}

export interface Place extends Ground {
  /** What's under the feet, when it isn't the ground. */
  readonly deck?: Deck;
}

export interface Valley extends Footing {
  readonly terrains: Terrains;
  readonly ways: Readonly<Record<WayId, Built>>;
  /** How high the flat tops of the ford's stones are. */
  readonly ford: number;
  at(x: number, z: number): Place;
  /** The highest island here, or none: out in the air. */
  island(x: number, z: number): WalkedId | undefined;
  /** The islands alone, without what's built on them: what the camera can't go into. */
  ground(x: number, z: number): number;
}

/** A way's own height goes on this far beside it, so its edge isn't a slope. */
const BESIDE = 0.25;
/** A way this far above the ground is a wall from the side. */
const STEP_UP = 0.3;
/** Out in the air: no ground anywhere near. */
const NOWHERE = -60;

/** How far apart the flat stones of a way are, along it. */
export const STONE_PITCH = 1.12;
export const stoneCount = (length: number): number => Math.round(length / STONE_PITCH);

/** Flat on every stone. The rise to the next one happens around the gap between them. */
const stair = (part: number, count: number): number => {
  const step = part * count;
  const gap = Math.round(step);
  return Math.min(1, Math.max(0, (gap - 0.5 + smoothstep(-0.3, 0.3, step - gap)) / count));
};

/** How far the ford's stones stand out of the water, and how steep they are under it. */
export const FORD_DRY = 0.07;
const FLANK = 0.7;

function build(id: WayId, terrains: Terrains): Built {
  const way: Way = WAYS[id];
  const line = createCourse<never>(way.line, []);
  const { length } = line;
  const [first, last] = [line.at(0), line.at(length)];
  const lower = terrains[way.from];
  const upper = way.to && terrains[way.to];
  const steps = Array.from({ length: Math.floor(length / 0.1) + 1 }, (_, i) => i * 0.1);
  const low = lower.height(first.x, first.z);
  const over = lower.river?.nearest(last.x, last.z).place.level ?? low;
  /** It's all the way up where the next island begins, and goes on into the ground from there. */
  const top = upper
    ? (steps.find((along) => {
        const { x, z } = line.at(along);
        return upper.rim(x, z) > 0.1;
      }) ?? length)
    : length;
  const landing = line.at(top + 0.5);
  const high = upper ? upper.height(landing.x, landing.z) : over + 0.36;
  const height = (along: number) => {
    const part = Math.min(1, Math.max(0, along / top));
    if (way.deck === 'stones') return low + (high - low) * stair(part, stoneCount(top));
    // A bridge of light hangs in a bow. Planks go up at once, and then lie level.
    if (way.deck === 'light') return low + (high - low) * part + 0.45 * Math.sin(Math.PI * part);
    return low + (high - low) * (way.deck === 'wood' ? smoothstep(0, 0.3, part) : part);
  };
  /** Clear of the ground, or over water too deep to stand in. */
  const clear = (along: number) => {
    const { x, z } = line.at(along);
    const [below, above] = [lower.at(x, z), upper?.at(x, z)];
    const ground = above && above.rim > 0 ? above : below;
    return ground.rim < EDGE || height(along) - ground.height > STEP_UP || ground.depth > WADE;
  };
  const from = steps.find(clear) ?? length;
  // A way that ends over the water has nowhere to get off at its end.
  const to = upper ? (steps.findLast(clear) ?? length) : length + 2;
  return { id, way, line, from, to, top, height };
}

export function createValley(terrains: Terrains, isOpen: (gate: GateId) => boolean): Valley {
  const ways = Object.fromEntries(
    (Object.keys(WAYS) as WayId[]).map((id) => [id, build(id, terrains)]),
  ) as Record<WayId, Built>;
  const all = Object.values(ways);
  const areas = WALKED.map((id) => {
    const { centre, half } = terrains[id].island;
    return { id, terrain: terrains[id], centre, reach: 1.2 * Math.max(half.x, half.z) };
  });

  /** Metres inside an island's edge. Far outside, only roughly. */
  const rimOf = ({ terrain, centre, reach }: (typeof areas)[number], x: number, z: number) => {
    const away = Math.hypot(x - centre.x, z - centre.z);
    return away > reach + 4 ? Math.max(NOWHERE, reach - away) : terrain.rim(x, z);
  };

  /** The island on top here, and how much room there is on whichever has the most. */
  const look = (x: number, z: number) => {
    let top: (typeof areas)[number] | undefined;
    let room = NOWHERE;
    let above = NOWHERE;
    for (let n = areas.length - 1; n >= 0; n -= 1) {
      const area = areas[n]!;
      const rim = rimOf(area, x, z);
      // Under the cliff of a higher island there's nowhere to stand.
      room = Math.max(room, Math.min(rim, -above - 0.1));
      above = Math.max(above, rim);
      if (rim > 0) top ??= area;
    }
    return { top, room };
  };

  /** Where someone is from a way: along its line, also before its start and past its end. */
  const beside = ({ line, way }: Built, x: number, z: number) => {
    const { place, distance } = line.nearest(x, z);
    const { along } = place;
    const onward = (x - place.x) * place.dx + (z - place.z) * place.dz;
    const past = along <= 0 ? Math.min(0, onward) : along >= line.length ? Math.max(0, onward) : 0;
    const aside = Math.sqrt(Math.max(0, distance ** 2 - past ** 2)) - way.half;
    return { along: along + past, aside };
  };

  const { river } = terrains;
  const crossing = FORD[Math.floor(FORD.length / 2)]!;
  const ford = (river.river?.nearest(crossing.x, crossing.z).place.level ?? 0) + FORD_DRY;
  /** The river's bed with the ford's stones on it. */
  const bed = (x: number, z: number): Place => {
    const ground = river.at(x, z);
    if (ground.depth < -FORD_DRY) return ground;
    const out = Math.min(...FORD.map((one) => Math.hypot(x - one.x, z - one.z) - one.radius));
    const height = ford - FLANK * Math.max(0, out);
    if (height <= ground.height) return ground;
    const depth = ground.depth - (height - ground.height);
    return { ...ground, height, depth, ...(out <= 0 ? { deck: 'stones' } : {}) };
  };

  const at = (x: number, z: number): Place => {
    const { top, room } = look(x, z);
    const land: Place = top
      ? top.id === 'river'
        ? bed(x, z)
        : top.terrain.at(x, z)
      : { height: NOWHERE, rim: room, depth: NOWHERE, path: 0, sand: 0 };
    let rim = room;
    let deck: Place | undefined;
    for (const one of all) {
      const { way, line } = one;
      const { along, aside } = beside(one, x, z);
      if (aside > 3 || along < one.from - 3 || along > one.to + 3) continue;
      const open = !way.gate || isOpen(way.gate);
      if (open || way.deck === 'stairs') {
        // The land ends at its sides: as close as a body can be, and nobody walks in under it.
        const across = aside - BESIDE - 0.2 - BODY;
        const before = Math.max(one.from - along, along - one.to) - (open ? 0 : 0.25);
        const out =
          across > 0 && before > 0 ? Math.hypot(across, before) : Math.max(across, before);
        rim = Math.min(rim, out + EDGE);
      }
      if (!open || along < 0 || along > line.length + (way.to ? 0 : BESIDE)) continue;
      const end = way.to ? Infinity : line.length - along - BODY;
      rim = Math.max(rim, Math.min(-aside, end) + EDGE);
      const height = one.height(along);
      if (aside <= BESIDE && height > land.height - 0.02) {
        deck = { height, rim, depth: NOWHERE, path: 0, sand: 0, deck: way.deck };
      }
    }
    return { ...(deck ?? land), rim };
  };

  return {
    terrains,
    ways,
    ford,
    at,
    rim: (x, z) => at(x, z).rim,
    height: (x, z) => at(x, z).height,
    island: (x, z) => look(x, z).top?.id,
    ground: (x, z) => look(x, z).top?.terrain.height(x, z) ?? NOWHERE,
  };
}
