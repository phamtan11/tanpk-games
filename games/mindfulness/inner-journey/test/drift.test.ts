import { describe, expect, it } from 'vitest';
import { GATE_IDS, type GateId } from '../src/content/ids.ts';
import { SEATS, WALKED, WAYS, type SeatId } from '../src/content/river.ts';
import { DRIFT, createDrift, waitAt, type Spot } from '../src/logic/leaf.ts';
import { createLandscape } from '../src/logic/landscape.ts';
import { SEAT_REACH } from '../src/logic/nearby.ts';
import { DOWN, UP, facing, getUp, sit, type Sitter } from '../src/logic/seat.ts';
import { canStand, turned, type Walker } from '../src/logic/walk.ts';

let open: readonly GateId[] = GATE_IDS;
const { terrains, valley, land } = createLandscape((gate) => open.includes(gate));

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe.each([
  ['with every way open', GATE_IDS],
  ['with only the way to the river open', GATE_IDS.slice(0, 2)],
] as const)('the leaf, %s', (_, gates) => {
  open = gates;
  const drift = createDrift(terrains, valley.height);
  const times = Array.from({ length: DRIFT * 10 + 1 }, (__, i) => i / 10);

  it('goes down the whole river in three minutes, and always onwards', () => {
    const [start, end] = [drift.at(0), drift.at(DRIFT)];
    expect(Math.hypot(start.x - SEATS.leaf.x, start.z - SEATS.leaf.z)).toBeLessThan(2);
    expect(end.z).toBeGreaterThan(19);
    expect(end.y).toBeLessThan(-15);
    const [first, second, edge] = drift.falls;
    expect(first).toBeGreaterThan(10);
    expect(second).toBeGreaterThan(first + 20);
    expect(edge).toBeGreaterThan(second + 60);
    expect(edge).toBeLessThan(DRIFT);
    for (const t of times) expect(drift.at(t + 0.1).y, `${t} s`).toBeLessThan(drift.at(t).y + 0.02);
  });

  it('goes at the water’s pace, and never jumps', () => {
    for (const t of times.slice(0, -1)) {
      const [now, next] = [drift.at(t), drift.at(t + 0.1)];
      const speed = Math.hypot(next.x - now.x, next.z - now.z) / 0.1;
      expect(speed, `${t} s`).toBeGreaterThan(0.2);
      expect(speed, `${t} s`).toBeLessThan(1.6);
    }
  });

  it('stays on the water, clear of the banks, the rocks and the stepping stones', () => {
    for (const t of times) {
      if (t > drift.falls[2] - 0.5) break;
      const leaf = drift.at(t);
      const over = drift.falls.some((at) => t > at - 0.5 && t < at + 2.2);
      if (over) continue;
      // One island can reach over the edge of another: the water it's on is the higher one.
      const waters = WALKED.filter((id) => terrains[id].rim(leaf.x, leaf.z) > 0)
        .map((id) => terrains[id].at(leaf.x, leaf.z))
        .map(({ depth, height }) => ({ depth, level: height + depth }));
      const { depth, level } = waters.reduce((a, b) => (b.level > a.level ? b : a));
      expect(depth, `${t} s`).toBeGreaterThan(0.08);
      expect(leaf.y, `${t} s`).toBeCloseTo(level, 1);
      const rock = land
        .around(leaf.x, leaf.z)
        .find((one) => Math.hypot(one.x - leaf.x, one.z - leaf.z) < one.radius + 0.15);
      expect(rock, `${t} s`).toBeUndefined();
      // Nothing that's built lies in the water there.
      const deck = valley.height(leaf.x, leaf.z);
      expect(deck < leaf.y || deck > leaf.y + 0.4, `${t} s`).toBe(true);
    }
  });

  it('is followed by a camera that’s never inside anything', () => {
    for (const t of times) {
      const { from } = drift.look(t);
      expect(from.y - valley.height(from.x, from.z), `${t} s`).toBeGreaterThan(0.9);
      const hit = land
        .around(from.x, from.z)
        .find(
          (one) =>
            one.top > from.y - 0.3 &&
            Math.hypot(one.x - from.x, one.z - from.z) < one.radius + 0.35,
        );
      expect(hit, `${t} s`).toBeUndefined();
    }
  });

  it('is in the camera’s sight, until it falls into the clouds', () => {
    for (const t of times) {
      if (t > drift.falls[2]) break;
      const { from, to } = drift.look(t);
      const leaf = drift.at(t);
      const away = far(from, leaf);
      expect(away, `${t} s`).toBeGreaterThan(2);
      expect(away, `${t} s`).toBeLessThan(9.5);
      const [ax, ay, az] = [to.x - from.x, to.y - from.y, to.z - from.z];
      const [bx, by, bz] = [leaf.x - from.x, leaf.y - from.y, leaf.z - from.z];
      const cos = (ax * bx + ay * by + az * bz) / (Math.hypot(ax, ay, az) * away);
      expect((Math.acos(Math.min(1, cos)) * 180) / Math.PI, `${t} s`).toBeLessThan(24);
    }
  });

  it('is in sight with less motion too, from places where the camera waits', () => {
    let gone = 0;
    for (const t of times) {
      if (t > drift.falls[2]) break;
      const { from, to } = drift.wait(waitAt(t));
      expect(from.y - valley.height(from.x, from.z), `${t} s`).toBeGreaterThan(1.3);
      const leaf = drift.at(t);
      const across =
        Math.atan2(leaf.x - from.x, leaf.z - from.z) - Math.atan2(to.x - from.x, to.z - from.z);
      const off = (Math.abs(Math.atan2(Math.sin(across), Math.cos(across))) * 180) / Math.PI;
      // As wide as a phone held upright.
      if (off > 16 || far(from, leaf) > 17) gone += 0.1;
    }
    // Around one bend it's out of the picture for a moment.
    expect(gone).toBeLessThan(9);
  });

  it('is followed gently', () => {
    const way = (t: number) => {
      const { from, to } = drift.look(t);
      const [x, y, z] = [to.x - from.x, to.y - from.y, to.z - from.z];
      const size = Math.hypot(x, y, z);
      return [x / size, y / size, z / size] as const;
    };
    for (const t of times.slice(0, -1)) {
      const speed = far(drift.look(t).from, drift.look(t + 0.1).from) / 0.1;
      expect(speed, `${t} s`).toBeLessThan(1.8);
      const [a, b] = [way(t), way(t + 0.1)];
      const cos = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const turn = (Math.acos(Math.min(1, cos)) * 180) / Math.PI / 0.1;
      expect(turn, `${t} s`).toBeLessThan(14);
    }
  });
});

describe('sitting down', () => {
  const places = (Object.keys(SEATS) as SeatId[]).flatMap((id) =>
    Array.from({ length: 24 }, (_, i) => {
      const angle = (i / 24) * Math.PI * 2;
      const away = (SEAT_REACH - 0.1) * (0.4 + 0.3 * (i % 3));
      const { x, z } = SEATS[id];
      return { id, x: x + Math.sin(angle) * away, z: z + Math.cos(angle) * away };
    }).filter(({ x, z }) => canStand(land, x, z) && valley.at(x, z).depth <= 0),
  );

  it('works from wherever the seat can be reached', () => {
    expect(new Set(places.map(({ id }) => id)).size).toBe(3);
    for (const { id, x, z } of places) {
      const seat = SEATS[id];
      const walker: Walker = { x, z, facing: 0, vx: 1, vz: 0 };
      let now: Sitter = { walker, seated: 0, since: 0 };
      let seconds = 0;
      while (now.seated < 1 && seconds < 12) {
        const next = sit(land, now, seat, 1 / 60);
        const step = Math.hypot(next.walker.x - now.walker.x, next.walker.z - now.walker.z);
        expect(step * 60).toBeLessThan(6);
        now = next;
        seconds += 1 / 60;
      }
      const from = `${id} from ${x.toFixed(1)}, ${z.toFixed(1)}`;
      expect(seconds, from).toBeLessThan(DOWN + 5);
      expect(Math.hypot(now.walker.x - seat.x, now.walker.z - seat.z), from).toBeLessThan(0.05);
      expect(Math.abs(turned(now.walker.facing - facing(seat, seat.towards))), from).toBeLessThan(
        0.05,
      );
    }
  }, 30_000);

  it('is on ground that can be stood on, looking out over the water', () => {
    for (const seat of Object.values(SEATS)) {
      expect(canStand(land, seat.x, seat.z)).toBe(true);
      // For the last one it's the pool at the foot of the great falls, a few metres out.
      const far = seat === SEATS.ending ? 0.6 : 1;
      const x = seat.x + (seat.towards.x - seat.x) * far;
      const z = seat.z + (seat.towards.z - seat.z) * far;
      expect(valley.at(x, z).depth).toBeGreaterThan(0.3);
    }
    const end = WAYS.jetty.line.at(-1)!;
    expect(Math.hypot(end.x - SEATS.leaf.x, end.z - SEATS.leaf.z)).toBeLessThan(1);
  });

  it('is undone by getting up, and then they can walk', () => {
    let seated = 1;
    let seconds = 0;
    while (seated > 0) {
      seated = getUp(seated, 1 / 60);
      seconds += 1 / 60;
    }
    expect(seated).toBe(0);
    expect(seconds).toBeCloseTo(UP, 1);
  });
});
