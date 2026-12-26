import { describe, expect, it } from 'vitest';
import { FRAGMENT_IDS, GATE_IDS, type GateId } from '../src/content/ids.ts';
import {
  ARCH,
  CRYSTALS,
  FORD,
  FRAGMENTS,
  KEEPSAKES,
  MEMORY_POINT,
  SAFE,
  SEAT,
  SPRING,
  START,
  STONES,
  TREES,
  WALKED,
  WAYS,
  type Point,
  type WalkedId,
} from '../src/content/river.ts';
import { FOUND_ON, openGates, playedOut, within, type Progress } from '../src/logic/gates.ts';
import { createLandscape } from '../src/logic/landscape.ts';
import { SEAT_REACH } from '../src/logic/nearby.ts';
import { createRng } from '../src/logic/noise.ts';
import { BODY, EDGE, WADE, canStand, walk, type Walker } from '../src/logic/walk.ts';

let open: readonly GateId[] = [];
const { terrains, valley, land, trees, standing } = createLandscape((gate) => open.includes(gate));

const GRID = 0.4;
const cell = ({ x, z }: Point) => `${Math.round(x / GRID)} ${Math.round(z / GRID)}`;
/**
 * Every place of a grid that can be walked to, with one more gate open than `before`. Only the way
 * behind that gate has changed, so the search goes on from the places beside it. A step on the
 * grid can always be taken back, so whoever got somewhere can also return.
 */
function reached(gates: readonly GateId[], before?: Set<string>): Set<string> {
  open = gates;
  const found = new Set(before);
  const next: [number, number][] = [];
  if (before) {
    const { line } = valley.ways[gates.at(-1)!];
    for (const key of before) {
      const [i, j] = key.split(' ').map(Number) as [number, number];
      if (line.nearest(i * GRID, j * GRID).distance > 3) continue;
      next.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
  } else next.push([Math.round(START.x / GRID), Math.round(START.z / GRID)]);
  while (next.length > 0) {
    const [i, j] = next.pop()!;
    const key = `${i} ${j}`;
    if (found.has(key) || !canStand(land, i * GRID, j * GRID)) continue;
    found.add(key);
    next.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return found;
}
const places: Set<string>[] = [];
for (let count = 0; count <= GATE_IDS.length; count += 1) {
  places.push(reached(GATE_IDS.slice(0, count), places.at(-1)));
}

/** Whether someone can come close enough to a thing to use it. */
const inReach = (found: Set<string>, { x, z }: Point, within_ = SEAT_REACH - 0.4) => {
  const [ci, cj] = [Math.round(x / GRID), Math.round(z / GRID)];
  const steps = Math.floor(within_ / GRID);
  for (let i = -steps; i <= steps; i += 1) {
    for (let j = -steps; j <= steps; j += 1) {
      if (Math.hypot(i, j) * GRID <= within_ && found.has(`${ci + i} ${cj + j}`)) return true;
    }
  }
  return false;
};

/** Everything there is to do, and the island it's on. */
const things: readonly (readonly [string, Point, WalkedId])[] = [
  ...FRAGMENT_IDS.map((id) => [id, FRAGMENTS[id], FOUND_ON[id]] as const),
  ...Object.entries(STONES).map(([id, at]) => [id, at, 'river'] as const),
  ['first', CRYSTALS.first, 'islet'],
  ['second', CRYSTALS.second, 'islet'],
  ['third', CRYSTALS.third, 'river'],
  ...Object.entries(KEEPSAKES).map(([id, at]) => [id, at, 'path'] as const),
  ['memory point', MEMORY_POINT, 'river'],
  ['jetty', { x: -0.9, z: -79.7 }, 'river'],
  ['seat', SEAT, 'falls'],
];

describe('the way through the valley', () => {
  it('opens island by island, and no way opens before its gate', () => {
    for (let count = 0; count <= GATE_IDS.length; count += 1) {
      const gates = GATE_IDS.slice(0, count);
      const islands = within(gates);
      for (const [name, at, on] of things) {
        expect(inReach(places[count]!, at), `${name} with ${gates.join(', ') || 'none'} open`).toBe(
          islands.has(on),
        );
      }
      // Nobody stands on an island that isn't open, at any of its places.
      open = gates;
      const wrong = [...places[count]!].filter((key) => {
        const [i, j] = key.split(' ').map(Number) as [number, number];
        const on = valley.island(i * GRID, j * GRID);
        return on && !islands.has(on);
      });
      expect(wrong).toEqual([]);
    }
  });

  it('lets someone walk there: straight along every way, up and back down', () => {
    open = GATE_IDS;
    for (const { line, way } of Object.values(valley.ways)) {
      for (const back of [false, true]) {
        const length = line.length;
        const from = line.at(back && way.to ? length : 0);
        let walker: Walker = { x: from.x, z: from.z, facing: 0, vx: 0, vz: 0 };
        let along = 0;
        const end = way.to ? length : length - 0.5;
        const start = back ? length : 0;
        for (let i = 0; i < 1200 && along < end - 0.3; i += 1) {
          const aim = line.at(back ? start - along - 0.5 : along + 0.5);
          const [dx, dz] = [aim.x - walker.x, aim.z - walker.z];
          const size = Math.hypot(dx, dz) || 1;
          const wish = { x: dx / size, z: dz / size, hurry: i % 2 === 0 };
          walker = walk(land, walker, wish, 1 / 30);
          const { place } = line.nearest(walker.x, walker.z);
          along = Math.max(along, back ? start - place.along : place.along);
          if (back && !way.to) break;
        }
        if (back && !way.to) continue;
        expect(along, `${way.deck} ${back ? 'down' : 'up'}`).toBeGreaterThan(end - 0.31);
      }
    }
  });

  it('has flat stones across the ford, out of the water and one stride apart', () => {
    open = [];
    const [first, last] = [FORD[0]!, FORD.at(-1)!];
    FORD.forEach((stone, i) => {
      const at = valley.at(stone.x, stone.z);
      expect(at.deck).toBe('stones');
      expect(at.depth).toBeLessThan(-0.04);
      expect(at.depth).toBeGreaterThan(-0.12);
      expect(canStand(land, stone.x, stone.z)).toBe(true);
      const next = FORD[i + 1];
      if (next) expect(Math.hypot(next.x - stone.x, next.z - stone.z)).toBeLessThan(1.25);
    });
    // From bank to bank the feet stay almost dry, both ways, and in a hurry too.
    for (const [from, to] of [
      [first, last],
      [last, first],
    ] as const) {
      let walker: Walker = { x: from.x, z: from.z, facing: 0, vx: 0, vz: 0 };
      let deepest = -1;
      for (let i = 0; i < 400 && Math.hypot(to.x - walker.x, to.z - walker.z) > 0.3; i += 1) {
        const [dx, dz] = [to.x - walker.x, to.z - walker.z];
        const size = Math.hypot(dx, dz);
        walker = walk(land, walker, { x: dx / size, z: dz / size, hurry: from === last }, 1 / 30);
        deepest = Math.max(deepest, valley.at(walker.x, walker.z).depth);
      }
      expect(Math.hypot(to.x - walker.x, to.z - walker.z)).toBeLessThan(0.35);
      expect(deepest).toBeLessThan(0.1);
    }
    // Whoever wades beside them can step up on one from any side.
    for (const { x, z } of FORD) {
      for (let turn = 0; turn < 8; turn += 1) {
        const [dx, dz] = [Math.sin((turn * Math.PI) / 4), Math.cos((turn * Math.PI) / 4)];
        let walker: Walker = { x: x + 1.6 * dx, z: z + 1.6 * dz, facing: 0, vx: 0, vz: 0 };
        for (let i = 0; i < 90; i += 1)
          walker = walk(land, walker, { x: -dx, z: -dz, hurry: false }, 1 / 30);
        const past = (walker.x - x) * -dx + (walker.z - z) * -dz;
        expect(past, `${x} from ${turn}`).toBeGreaterThan(0);
      }
    }
  });

  it('never lets anyone fall off, wade too deep or jump', { timeout: 30_000 }, () => {
    open = GATE_IDS;
    const rng = createRng('valley');
    const starts = [
      ...Object.values(valley.ways).flatMap(({ line }) =>
        [0.2, 0.5, 0.8].map((part) => line.at(line.length * part)),
      ),
      ...Object.values(SAFE),
    ];
    let [edge, deep, leap, drop] = [Infinity, -Infinity, 0, 0];
    for (const from of starts) {
      for (let trip = 0; trip < 3; trip += 1) {
        let walker: Walker = { x: from.x, z: from.z, facing: 0, vx: 0, vz: 0 };
        let way = rng.next() * Math.PI * 2;
        const delta = trip % 2 ? 1 / 20 : 1 / 60;
        for (let i = 0; i < 400; i += 1) {
          if (i % 30 === 0) way += (rng.next() - 0.5) * 2.4;
          const wish = { x: Math.cos(way), z: Math.sin(way), hurry: trip === 0 };
          const next = walk(land, walker, wish, delta);
          const [was, is] = [valley.at(walker.x, walker.z), valley.at(next.x, next.z)];
          leap = Math.max(leap, Math.hypot(next.x - walker.x, next.z - walker.z) / delta);
          drop = Math.max(drop, Math.abs(is.height - was.height));
          edge = Math.min(edge, is.rim);
          deep = Math.max(deep, is.depth);
          walker = next;
        }
      }
    }
    expect(edge).toBeGreaterThanOrEqual(EDGE - 1e-9);
    expect(deep).toBeLessThanOrEqual(WADE);
    // Pushed off an edge, nobody moves faster than they can run, by much.
    expect(leap).toBeLessThan(9);
    expect(drop).toBeLessThan(0.35);
  });

  it('has nowhere to get stuck: from every place there’s a way on', { timeout: 60_000 }, () => {
    open = GATE_IDS;
    const stuck = [...places[4]!].filter((key, n) => {
      if (n % 3) return false;
      const [i, j] = key.split(' ').map(Number) as [number, number];
      const [x, z] = [i * GRID, j * GRID];
      return ![0, 1, 2, 3, 4, 5, 6, 7].some((turn) => {
        const angle = (turn * Math.PI) / 4;
        const wish = { x: Math.cos(angle), z: Math.sin(angle), hurry: false };
        let walker: Walker = { x, z, facing: 0, vx: 0, vz: 0 };
        for (let step = 0; step < 6; step += 1) walker = walk(land, walker, wish, 0.05);
        return Math.hypot(walker.x - x, walker.z - z) > 0.1;
      });
    });
    expect(stuck).toEqual([]);
  });

  it('leads along steep ground instead of stopping at it', { timeout: 60_000 }, () => {
    open = GATE_IDS;
    const steep = (x: number, z: number) =>
      valley.at(x, z).rim >= EDGE &&
      valley.at(x, z).depth <= WADE &&
      land.around(x, z).length === 0 &&
      !canStand(land, x, z);
    /** Of eight directions from each place beside a bank, how many lead nowhere. */
    const held = [...places[4]!].flatMap((key, n) => {
      if (n % 2) return [];
      const [i, j] = key.split(' ').map(Number) as [number, number];
      const [x, z] = [i * GRID, j * GRID];
      if (![-GRID, GRID].some((by) => steep(x + by, z) || steep(x, z + by))) return [];
      return [0, 1, 2, 3, 4, 5, 6, 7].filter((turn) => {
        const angle = (turn * Math.PI) / 4;
        const wish = { x: Math.sin(angle), z: Math.cos(angle), hurry: false };
        let walker: Walker = { x, z, facing: 0, vx: 0, vz: 0 };
        for (let step = 0; step < 24; step += 1) walker = walk(land, walker, wish, 0.05);
        return Math.hypot(walker.x - x, walker.z - z) < 0.5;
      }).length;
    });
    expect(held.length).toBeGreaterThan(20);
    // Only the one straight at it. It was almost three of eight when nobody slid along a bank.
    expect(held.reduce((sum, one) => sum + one, 0) / held.length).toBeLessThan(1);
  });

  it('joins the places where Continue starts to the start, there and back', () => {
    for (const [id, at] of Object.entries(SAFE)) {
      expect(places[4]!.has(cell(at)), id).toBe(true);
    }
  });
});

describe('the map', () => {
  it('has each thing on its island, on dry land, clear of the others', () => {
    open = GATE_IDS;
    for (const [name, { x, z }, on] of things) {
      if (name === 'jetty') continue;
      expect(valley.island(x, z), name).toBe(on);
      expect(valley.at(x, z).depth, name).toBeLessThan(1);
      expect(terrains[on].rim(x, z), name).toBeGreaterThan(1);
    }
    for (const [a, one] of things.entries()) {
      for (const two of things.slice(a + 1)) {
        // The letter lies on the chair, and one tree has the ribbons.
        if (one[0] === 'letter' && two[0] === 'chair') continue;
        const away = Math.hypot(one[1].x - two[1].x, one[1].z - two[1].z);
        expect(away, `${one[0]} and ${two[0]}`).toBeGreaterThan(2);
      }
    }
  });

  it('has a safe spot in every area to come back to', () => {
    for (const [id, { x, z }] of Object.entries(SAFE)) {
      open = openGates({ fragments: [], stones: false, light: false, visited: [id as 'shore'] });
      expect(canStand(land, x, z), id).toBe(true);
      expect(valley.island(x, z)).toBe(id);
    }
  });

  it('keeps the light’s way free of trunks, stones and hills', () => {
    const lights = [SPRING, ...Object.values(CRYSTALS), ARCH];
    const kinds = Object.values(standing).flatMap(({ obstacles }) => obstacles);
    for (const [i, to] of lights.entries()) {
      const from = lights[i - 1];
      if (!from) continue;
      const height = (at: Point) => valley.ground(at.x, at.z) + 1.3;
      for (let t = 0.12; t < 0.9; t += 0.02) {
        const [x, z] = [from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t];
        const y = height(from) + (height(to) - height(from)) * t;
        expect(y - valley.ground(x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(0.5);
        const hit = kinds.find(
          (one) => one.top > y && Math.hypot(one.x - x, one.z - z) < one.radius + 0.1,
        );
        expect(hit).toBeUndefined();
      }
    }
  });

  it('has woods beyond the shore that leave the ways and the paths free', () => {
    for (const id of ['path', 'river', 'falls'] as const) {
      const grown = trees[id].slice(TREES[id].length);
      expect(grown.length, id).toBeGreaterThan(8);
      for (const { x, z } of grown) {
        for (const path of terrains[id].paths) {
          expect(path.nearest(x, z).distance).toBeGreaterThan(2);
        }
      }
    }
    for (const { line, half } of Object.values(WAYS)) {
      expect(half).toBeGreaterThan(BODY);
      expect(line.length).toBeGreaterThan(1);
    }
  });
});

describe('the gates', () => {
  const nothing: Progress = { fragments: [], stones: false, light: false, visited: ['shore'] };

  it('open one after another, each for something that can be done by then', () => {
    expect(openGates(nothing)).toEqual([]);
    const boat = { ...nothing, fragments: [{ id: 'boat' as const }] };
    expect(openGates(boat)).toEqual(['stones']);
    const two = { ...boat, fragments: [...boat.fragments, { id: 'key' as const }] };
    expect(openGates(two)).toEqual(['stones', 'mist']);
    expect(openGates({ ...two, stones: true })).toEqual(['stones', 'mist', 'bridge']);
    expect(openGates({ ...two, stones: true, light: true })).toEqual(GATE_IDS);
  });

  it('lead to the end from the start, and from any save, without a meditation', () => {
    const flags = [false, true];
    for (let some = 0; some < 2 ** FRAGMENT_IDS.length; some += 1) {
      const fragments = FRAGMENT_IDS.filter((_, i) => some & (2 ** i)).map((id) => ({ id }));
      for (const stones of flags) {
        for (const light of flags) {
          for (const area of ['shore', 'path', 'river', 'falls'] as const) {
            const from: Progress = { fragments, stones, light, visited: [area] };
            // Nobody starts behind a closed gate.
            expect(within(openGates(from)).has(area)).toBe(true);
            const end = playedOut(from);
            expect(within(openGates(end)).size).toBe(WALKED.length);
            expect(end.fragments.length).toBe(FRAGMENT_IDS.length);
          }
        }
      }
    }
  });
});
