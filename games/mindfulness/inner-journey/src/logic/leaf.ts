/**
 * Let It Go: a leaf goes down the whole river, from the jetty over both small falls and off the
 * edge of the shore, in three minutes. It goes as fast as the water does there. The camera comes
 * after it, a little above, and is never in the way of anything
 * (docs/inner-journey/game-design.md, "Let It Go").
 */
import { JETTY_SEAT, ROCKS, type Point, type WalkedId } from '../content/river.ts';
import type { Course } from './course.ts';
import { smoothstep } from './noise.ts';
import { rockObstacle } from './obstacles.ts';
import type { RiverKey, Terrain } from './terrain.ts';

/** From the jetty until it's out of sight, in seconds. */
export const DRIFT = 180;
/** When each of the three lines comes up, and how long it stays, in seconds. */
export const LINES_AT = [26, 84, 138] as const;
export const LINE_STAYS = 11;
/** How long the words are on the leaf before only the leaf remains. */
export const WORDS_STAY = 9;

/**
 * With less motion the camera doesn't travel. It waits where it would have been at `from`, looking
 * at where the leaf is at `to`, `until` the next place: the leaf drifts through each of them.
 */
export const WAITS = [
  { until: 18.3, from: 0, to: 12 },
  { until: 34.5, from: 21, to: 25 },
  { until: 49, from: 36.5, to: 40 },
  { until: 61.3, from: 49, to: 59 },
  { until: 90, from: 64, to: 76 },
  { until: 120, from: 100.5, to: 102.5 },
  { until: 136, from: 121.5, to: 125 },
  { until: Infinity, from: 139, to: 144 },
] as const;
/** How much higher it waits than it would have passed. */
const WAITS_UP = 0.5;

/** Which of them the camera waits at. */
export const waitAt = (seconds: number): number => WAITS.findIndex(({ until }) => seconds < until);

/** Which of the lines is up, if any. */
export function lineAt(seconds: number): number | undefined {
  const n = LINES_AT.findLastIndex((from) => seconds >= from);
  return n >= 0 && seconds < LINES_AT[n]! + LINE_STAYS ? n : undefined;
}

export interface Spot extends Point {
  readonly y: number;
}
export interface Look {
  readonly from: Spot;
  readonly to: Spot;
}
export interface Drift {
  /** When it goes over each of the falls, and over the edge. */
  readonly falls: readonly [number, number, number];
  /** Where the leaf is, and the way it's carried. Time goes on after the end, down into the clouds. */
  at(seconds: number): Spot & { readonly dx: number; readonly dz: number };
  /** Where the camera is as it comes after it, and what it looks at. */
  look(seconds: number): Look;
  /** Where it waits instead, at one of `WAITS`. */
  wait(one: number): Look;
}

/** How fast the water runs, by half its width (world/water.ts draws it like this). */
export const waterSpeed = (half: number): number => Math.min(1.05, Math.max(0.32, 2 / half));

/** The leaf is this wide around, with some room, when it passes a stone in the stream. */
const ROOM = 0.42;
/** How long it takes to come down each of the falls: it's a leaf. And how long it falls at the end. */
const DOWN = 1.9;
const AWAY = 6;
/** The camera: this far behind the leaf, this far above the water, and above anything else. */
const BEHIND = 4.6;
const ABOVE = 2.25;
const OVER = 1.25;
/** The time between two of the places it's worked out for. */
const TICK = 0.2;
/** The river before the jetty that the camera needs, in metres. */
const BEFORE = 7;

type Row = [time: number, x: number, y: number, z: number];

const ISLES = ['river', 'path', 'shore'] as const satisfies readonly WalkedId[];

/** Evens out a row of numbers: each becomes the mean of those around it, a few times over. */
function eased(values: readonly number[], reach: number, times = 3): number[] {
  let now = [...values];
  for (let n = 0; n < times; n += 1) {
    const sums = [0];
    for (const value of now) sums.push(sums.at(-1)! + value);
    now = now.map((_, i) => {
      // As far on one side as on the other, so the ends stay where they are.
      const wide = Math.min(reach, i, now.length - 1 - i);
      return (sums[i + wide + 1]! - sums[i - wide]!) / (2 * wide + 1);
    });
  }
  return now;
}

/**
 * How far to the right of the middle of the stream it goes, all the way down one island: it
 * wanders, and goes around the stones.
 */
function aside(river: Course<RiverKey>, id: WalkedId, from: number, to: number, first: number) {
  const count = Math.max(2, Math.ceil((to - from) / 0.1));
  const alongs = Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
  const stones = ROCKS[id]
    .map((rock) => rockObstacle(rock, 0))
    .filter(({ x, z }) => {
      const { place, distance } = river.nearest(x, z);
      return distance < place.half;
    });
  const places = alongs.map((along) => river.at(along));
  let offs = places.map(({ half, along }, i) => {
    const wander = 0.24 * half * Math.sin(along * 0.21 + ISLES.indexOf(id as never) * 2.1);
    return first + (wander - first) * smoothstep(0, 9, 0.1 * i);
  });
  // Around the stones, and smoothly: the two pull at each other until both are content.
  for (let round = 0; round < 40; round += 1) {
    offs = eased(offs, 6, 1).map((off, i) => {
      if (i === 0) return first;
      const { x, z, dx, dz, half } = places[i]!;
      let now = off;
      for (const stone of stones) {
        const [px, pz] = [stone.x - x, stone.z - z];
        const down = px * dx + pz * dz;
        const across = pz * dx - px * dz;
        const wide = Math.sqrt(Math.max(0, (stone.radius + ROOM) ** 2 - down ** 2));
        if (Math.abs(now - across) < wide) {
          // Past it where there's more water.
          now = across + (across > 0 ? -wide : wide);
        }
      }
      return Math.min(half - 0.5, Math.max(0.5 - half, now));
    });
  }
  return places.map((place, i) => ({ ...place, off: offs[i]! }));
}

/**
 * `height` is what the camera has to stay above: the land, and whatever is built on it.
 */
export function createDrift(
  terrains: Readonly<Record<(typeof ISLES)[number], Terrain>>,
  height: (x: number, z: number) => number,
): Drift {
  const rows: Row[] = [];
  const lips: number[] = [];
  let time = 0;
  let enters: { x: number; z: number } | undefined;
  for (const id of ISLES) {
    const { rim } = terrains[id];
    const river = terrains[id].river!;
    const start = enters ?? JETTY_SEAT;
    const { place, distance, side } = river.nearest(start.x, start.z);
    // From the jetty's end, or wherever the fall above comes down.
    // Ahead of whoever sits there, and a little to their right, clear of the lantern.
    const first = enters ? distance * side : 1.85;
    const from = place.along + (enters ? 0 : 2.1);
    if (!enters) {
      // What lies upstream is only for the camera.
      for (let back = BEFORE; back > 0; back -= 0.1) {
        const { x, z, dx, dz, level } = river.at(from - back);
        rows.push([-back, x - dz * first, level, z + dx * first]);
      }
    }
    let last: Row | undefined;
    /** The way the river goes where it leaves the island. */
    let over = { dx: 0, dz: 1 };
    for (const place of aside(river, id, from, river.length, first)) {
      const { x, z, dx, dz, half, level, off, along } = place;
      const row: Row = [time, x - dz * off, level, z + dx * off];
      // The edge isn't straight across: it's wherever this leaf gets to it.
      if (last && along > river.length / 2 && rim(row[1], row[3]) < 0.05) break;
      over = { dx, dz };
      if (last) {
        time += Math.hypot(row[1] - last[1], row[3] - last[3]) / waterSpeed(half);
        row[0] = time;
      }
      rows.push(row);
      last = row;
    }
    lips.push(time);
    // Over the edge, and down to the next island's water, or away.
    const { dx, dz } = over;
    const [, x, y, z] = last!;
    const next = ISLES[ISLES.indexOf(id) + 1];
    const seconds = next ? DOWN : AWAY;
    const onward = next ? 1.5 : 4.5;
    const lands = { x: x + dx * onward, z: z + dz * onward };
    const down = next
      ? y - terrains[next].river!.nearest(lands.x, lands.z).place.level
      : 0.5 * 1.3 * AWAY ** 2;
    for (let n = 1; n <= 12; n += 1) {
      const part = n / 12;
      rows.push([
        time + seconds * part,
        x + dx * onward * part,
        y - down * part ** 2,
        z + dz * onward * part,
      ]);
    }
    time += seconds;
    enters = lands;
  }

  // The falls take their own time. The water in between is a little faster or slower than
  // it looks, so that it all takes three minutes.
  const still = 2 * DOWN + AWAY;
  const pace = (DRIFT - still) / (time - still);
  const paced = (at: number) => {
    if (at <= 0) return at;
    let out = 0;
    let before = 0;
    for (const [n, lip] of lips.entries()) {
      const falls = n < 2 ? DOWN : AWAY;
      if (at <= lip) return out + (at - before) * pace;
      out += (lip - before) * pace;
      if (at <= lip + falls) return out + (at - lip);
      out += falls;
      before = lip + falls;
    }
    return out + (at - before);
  };
  for (const row of rows) row[0] = paced(row[0]);

  // The same way again, at even times.
  const begins = rows[0]![0];
  const count = Math.round((DRIFT - begins) / TICK);
  const [xs, ys, zs]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0, n = 0; i <= count; i += 1) {
    const at = begins + ((DRIFT - begins) * i) / count;
    while (n < rows.length - 2 && rows[n + 1]![0] < at) n += 1;
    const [a, b] = [rows[n]!, rows[n + 1]!];
    const t = Math.min(1, Math.max(0, (at - a[0]) / Math.max(1e-6, b[0] - a[0])));
    xs.push(a[1] + (b[1] - a[1]) * t);
    ys.push(a[2] + (b[2] - a[2]) * t);
    zs.push(a[3] + (b[3] - a[3]) * t);
  }
  const step = (DRIFT - begins) / count;
  const read = (row: readonly number[], seconds: number) => {
    const at = Math.min(count, Math.max(0, (seconds - begins) / step));
    const i = Math.min(count - 1, Math.floor(at));
    return row[i]! + (row[i + 1]! - row[i]!) * (at - i);
  };

  // The camera comes along the same way, a few metres later. Where the leaf goes over the edge
  // for good, it stays behind.
  const walked = [0];
  for (let i = 1; i <= count; i += 1) {
    walked.push(walked[i - 1]! + Math.hypot(xs[i]! - xs[i - 1]!, zs[i]! - zs[i - 1]!));
  }
  const edge = walked[Math.round((paced(lips[2]!) - begins) / step)]!;
  const trail: number[] = [];
  for (let i = 0, n = 0; i <= count; i += 1) {
    const to = Math.min(walked[i]!, edge + 0.6) - BEHIND;
    while (n < count - 1 && walked[n + 1]! < to) n += 1;
    const stride = walked[n + 1]! - walked[n]!;
    trail.push(n + (stride > 0 ? Math.min(1, Math.max(0, (to - walked[n]!) / stride)) : 0));
  }
  const on = (row: readonly number[], at: number) => {
    const i = Math.min(count - 1, Math.floor(at));
    return row[i]! + (row[i + 1]! - row[i]!) * (at - i);
  };
  const seconds = (much: number) => Math.round(much / step);
  const eyeX = eased(
    trail.map((at) => on(xs, at)),
    seconds(1.4),
  );
  const eyeZ = eased(
    trail.map((at) => on(zs, at)),
    seconds(1.4),
  );
  /** What it has to be above right there. */
  const floor = trail.map((at, i) => {
    let most = on(ys, at) + ABOVE;
    for (const [ax, az] of [
      [0, 0],
      [0.9, 0],
      [-0.9, 0],
      [0, 0.9],
      [0, -0.9],
    ] as const) {
      most = Math.max(most, height(eyeX[i]! + ax, eyeZ[i]! + az) + OVER);
    }
    return most;
  });
  // Up before it has to be, and down only once it's past.
  const early = seconds(2.6);
  const high = floor.map((_, i) => Math.max(...floor.slice(Math.max(0, i - early), i + early + 1)));
  const eyeY = eased(high, seconds(1.2), 2);
  // It looks at the water just ahead of the leaf, and follows it down more gently than it falls.
  // Off the edge of the shore it looks out over the clouds instead.
  const last = rows.find(([at]) => at >= paced(lips[2]!))![2];
  const seen = ys.map((y, i) => (begins + i * step > paced(lips[2]!) ? last : y));
  const [toX, toY, toZ] = [xs, seen, zs].map((row) => {
    const ahead = row.map((_, i) => row[Math.min(count, i + seconds(1.6))]!);
    return eased(ahead, seconds(1.6));
  }) as [number[], number[], number[]];

  return {
    falls: [paced(lips[0]!), paced(lips[1]!), paced(lips[2]!)],
    at(at) {
      const over = Math.max(0, at - DRIFT);
      const [x, y, z] = [read(xs, at), read(ys, at) - 6 * over, read(zs, at)];
      const [bx, bz] = [read(xs, Math.min(at, DRIFT) - 0.5), read(zs, Math.min(at, DRIFT) - 0.5)];
      const long = Math.hypot(x - bx, z - bz) || 1;
      return { x, y, z, dx: (x - bx) / long, dz: (z - bz) / long };
    },
    look(at) {
      return {
        from: { x: read(eyeX, at), y: read(eyeY, at), z: read(eyeZ, at) },
        to: { x: read(toX, at), y: read(toY, at) + 0.35, z: read(toZ, at) },
      };
    },
    wait(one) {
      const { from, to } = WAITS[one] ?? WAITS[0];
      return {
        from: { x: read(eyeX, from), y: read(eyeY, from) + WAITS_UP, z: read(eyeZ, from) },
        to: { x: read(xs, to), y: read(ys, to), z: read(zs, to) },
      };
    },
  };
}
