import { describe, expect, it } from 'vitest';
import { CRYSTALS, FRAGMENTS, STONES, type StoneId } from '../src/content/river.ts';
import {
  CRYSTAL_IDS,
  SOLVED,
  UNTURNED,
  astray,
  flowing,
  pointing,
  turnOn,
  type Eighth,
  type Turns,
} from '../src/logic/light.ts';
import { REACH, nearest } from '../src/logic/nearby.ts';
import { SPARKS, ageOf } from '../src/logic/sparks.ts';
import {
  DARK,
  LIT,
  ORDER,
  REST,
  ROUND,
  TURN,
  pulse,
  solved,
  speaking,
  touch,
  type Stones,
} from '../src/logic/stones.ts';

const touched = (ids: readonly StoneId[], from: Stones = DARK) =>
  ids.reduce((stones, id) => touch(stones, id).stones, from);

describe('the Silent Stones', () => {
  it('are solved by one order only: the one they speak in', () => {
    const right: string[] = [];
    for (const a of ORDER)
      for (const b of ORDER)
        for (const c of ORDER) if (solved(touched([a, b, c]))) right.push([a, b, c].join(' '));
    expect(right).toEqual([ORDER.join(' ')]);
    const spoken = ORDER.map((_, i) => speaking((i + 0.5) * TURN)?.id);
    expect(spoken).toEqual(ORDER);
  });

  it('stay lit in turn, and go dark for one out of order or one that’s lit', () => {
    const [ripple, leaf, wave] = ORDER as [StoneId, StoneId, StoneId];
    expect(touch(DARK, ripple)).toEqual({ stones: { lit: [ripple] }, did: 'right' });
    expect(touch(touched([ripple]), wave)).toEqual({ stones: DARK, did: 'wrong' });
    expect(touch(touched([ripple]), ripple)).toEqual({ stones: DARK, did: 'reset' });
    expect(touch(touched([ripple, leaf]), wave)).toEqual({ stones: LIT, did: 'solved' });
    // From any wrong turn, the right order still works at once.
    expect(solved(touched([wave, leaf, ripple, wave, ripple, leaf, wave]))).toBe(true);
    for (const id of ORDER) expect(touch(LIT, id)).toEqual({ stones: LIT, did: 'nothing' });
  });

  it('rest after they’ve spoken, and begin again', () => {
    expect(speaking(ROUND - REST / 2)).toBeUndefined();
    expect(speaking(ROUND + 0.1)?.id).toBe(ORDER[0]);
    expect(speaking(-ROUND + 0.1)?.id).toBe(ORDER[0]);
    expect(speaking(TURN / 4)?.part).toBeCloseTo(0.25);
    expect([0, 1].map(pulse)).toEqual([0, 0]);
    expect(Math.max(...[0.1, 0.2, 0.3, 0.4, 0.5].map(pulse))).toBeGreaterThan(0.95);
  });

  it('all stand on the map', () => {
    expect(ORDER).toEqual(Object.keys(STONES));
  });
});

describe('Flowing Light', () => {
  const eighths = [0, 1, 2, 3, 4, 5, 6, 7] as const;

  it('has exactly one way to turn the crystals', () => {
    const right: Turns[] = [];
    for (const first of eighths)
      for (const second of eighths)
        for (const third of eighths) {
          const turns = { first, second, third };
          if (flowing(turns).solved) right.push(turns);
        }
    expect(right).toEqual([SOLVED]);
    // North-west, west, north-west.
    expect(SOLVED).toEqual({ first: 7, second: 6, third: 7 });
  });

  it('starts unsolved, and every crystal takes some turning', () => {
    expect(flowing(UNTURNED)).toMatchObject({ lit: ['first'], solved: false });
    for (const id of CRYSTAL_IDS) expect(UNTURNED[id]).not.toBe(SOLVED[id]);
  });

  it('is solved by turning whatever stands astray, one eighth at a time', () => {
    let turns = UNTURNED;
    let count = 0;
    for (let id = astray(turns); id; id = astray(turns)) {
      turns = turnOn(turns, id);
      count += 1;
      expect(count).toBeLessThan(24);
    }
    expect(flowing(turns).solved).toBe(true);
    // Any turn can be undone by turning on.
    const round = eighths.reduce((now) => turnOn(now, 'second'), turns);
    expect(round).toEqual(turns);
  });

  it('follows the light: a beam to each crystal it reaches, and one that fades out', () => {
    const half = { ...UNTURNED, first: SOLVED.first };
    const { beams, lit } = flowing(half);
    expect(lit).toEqual(['first', 'second']);
    expect(beams.map(({ arrives }) => arrives)).toEqual([true, true, false]);
    expect(beams[1]).toMatchObject({ from: CRYSTALS.first, to: CRYSTALS.second });
    expect(flowing(SOLVED).beams).toHaveLength(4);
    expect(astray(SOLVED)).toBeUndefined();
  });

  it('turns clockwise from the north', () => {
    expect(pointing(0)).toEqual({ x: 0, z: -1 });
    expect(pointing(2)).toEqual({ x: 1, z: 0 });
    expect(pointing(4 as Eighth).z).toBe(1);
    expect(pointing(5).x).toBeCloseTo(-Math.SQRT1_2);
  });
});

describe('the sparks over what others left behind', () => {
  it('go up all the time, wherever it lies', () => {
    for (const { x } of Object.values(FRAGMENTS)) {
      for (const time of [undefined, 0, 1.7, 40, 600]) {
        const ages = Array.from({ length: SPARKS }, (_, i) => ageOf(i, x * 0.7, time));
        ages.sort((a, b) => a - b);
        for (const [i, age] of ages.entries()) {
          expect(age).toBeGreaterThanOrEqual(0);
          expect(age).toBeLessThan(1);
          // Evenly one after another, so some are always over whoever stands before it.
          if (i) expect(age - ages[i - 1]!).toBeCloseTo(1 / SPARKS);
        }
      }
    }
    expect(ageOf(0, -3, 2)).toBeGreaterThan(ageOf(0, -3, 1));
  });
});

describe('what the player means', () => {
  const north = { x: 0, z: 0, facing: 0 };
  const one = { id: 'one', x: 0, z: -2 };
  const two = { id: 'two', x: 0.3, z: -2.1 };

  it('is the nearest thing they face', () => {
    expect(nearest([one, two], north)?.id).toBe('one');
    expect(nearest([one], { ...north, facing: Math.PI })).toBeUndefined();
    expect(nearest([{ ...one, z: -REACH - 0.1 }], north)).toBeUndefined();
    expect(nearest([{ ...one, z: -REACH - 0.1, radius: 0.5 }], north)?.id).toBe('one');
    expect(nearest([{ ...one, reach: 1.9 }], north)).toBeUndefined();
    // Right behind them, but at their feet.
    expect(nearest([{ id: 'feet', x: 0, z: 0.5 }], north)?.id).toBe('feet');
    expect(nearest([], north)).toBeUndefined();
    // Nobody climbs out of the water onto a jetty.
    expect(nearest([{ ...one, dry: true }], { ...north, wet: true })).toBeUndefined();
    expect(nearest([{ ...one, dry: true }], north)?.id).toBe('one');
  });

  it('stays the same while two things are about as near', () => {
    expect(nearest([one, two], north, 'two')?.id).toBe('two');
    // Walking slowly from one to the other changes it once, and not back.
    let meant: string | undefined;
    const seen: (string | undefined)[] = [];
    const [left, right] = [
      { id: 'left', x: -1, z: -1.5 },
      { id: 'right', x: 1, z: -1.5 },
    ];
    for (let i = 0; i <= 200; i += 1) {
      const x = -1 + i / 100 + 0.02 * Math.sin(i);
      meant = nearest([left, right], { x, z: 0, facing: 0 }, meant)?.id;
      if (seen.at(-1) !== meant) seen.push(meant);
    }
    expect(seen).toEqual(['left', 'right']);
  });
});
