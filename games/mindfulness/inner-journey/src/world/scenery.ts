/**
 * The river, its islands and everything that grows on them. It puts together what the map
 * (content/river.ts) and the planting (logic/planting.ts) say, and keeps no rules of its own.
 *
 * Every island is there from the start as it's seen from far away. What only shows close by, the
 * fine ground, the grass and the small things, is there for the shore from the start too, and
 * grows on the others between the frames, long before anyone gets there.
 */
import { Group, Vector3, type Camera, type Mesh, type Vector4 } from 'three';
import {
  DRIFTWOOD,
  GREAT_FALLS,
  ISLANDS,
  FORD,
  ROCKS,
  TREES,
  WALKED,
  type IslandId,
  type Tree,
  type WalkedId,
  type Round,
} from '../content/river.ts';
import { CLOSE_BY, type Landscape } from '../logic/landscape.ts';
import { createRng } from '../logic/noise.ts';
import { rimStones, undergrowth, type Plant } from '../logic/planting.ts';
import { atOnce, forAWhile, type Slowly } from '../logic/slowly.ts';
import { surveying, type Survey } from '../logic/survey.ts';
import type { Terrain } from '../logic/terrain.ts';
import type { Nature } from './assets.ts';
import { createClouds, type Puff } from './clouds.ts';
import { createFalls } from './falls.ts';
import { createGroundMaterial, createIsland } from './ground.ts';
import type { Air } from './materials.ts';
import { createMeadow } from './meadow.ts';
import { ink } from './palette.ts';
import { createPlants, type Plants, type Standing } from './plants.ts';
import type { Level } from './quality.ts';
import { createWater, createWaterMaterial, type Landing } from './water.ts';

/** Where the water of each island ends: in the pool below it, or in the clouds. */
const POOLS: Readonly<Record<IslandId, number>> = {
  shore: -24,
  path: 0,
  river: 3.3,
  islet: 0,
  falls: 7.5,
  below: 0,
  beyond: 0,
};
/** Where the water from the island above comes down, in the river of the one below. */
const LANDINGS: Partial<Record<IslandId, Landing>> = {
  shore: { x: 1.6, z: -26.4, radius: 3.6 },
  path: { x: 3.3, z: -67.2, radius: 3 },
  river: { x: 1.1, z: -115, radius: 3.4 },
  falls: { x: 0, z: -154, radius: 9.5 },
};
/** How far from its edge an island is shown as it is close by, in metres. */
const CLOSE = 16;
/** From here on upstream, the woods and the mist hide the islands downstream of the shore. */
const HIDDEN = -75;
/** Far below everything: a stone with this water level is never wet. */
const DRY = -100;

const FERN = ink('moss', 'teal', 0.22);
const BUSHES = [ink('moss', 'teal', 0.3), ink('moss', 'gold', 0.3), ink('moss', 'river', 0.25)];

/** The log on the beach: the bare tree, laid down where the water left it. */
function driftwood(height: (x: number, z: number) => number): Standing & { readonly kind: 'bare' } {
  const { from, to, radius } = DRIFTWOOD;
  const rise = height(to.x, to.z) - height(from.x, from.z);
  return {
    kind: 'bare',
    x: from.x,
    y: height(from.x, from.z) + radius * 0.7,
    z: from.z,
    scale: radius / 0.5,
    // Upright, a tree points up. Leaning a quarter turn lays it along the way it's turned to, and
    // a little less lets it go up with the beach.
    lean: Math.PI / 2 - Math.atan2(rise, Math.hypot(to.x - from.x, to.z - from.z)) - 0.03,
    turn: Math.atan2(to.x - from.x, to.z - from.z),
  };
}

/** A boulder in a cliff's side is wider than it's high. */
const squat = (one: Plant): Standing => ({ ...one, tall: 0.7 + 0.5 * one.chance });

/** Clouds under and between the islands, and spray at the feet of the falls. */
function puffs(): Puff[] {
  const rng = createRng('inner-journey/clouds');
  const some = (count: number, make: (i: number) => Puff) =>
    Array.from({ length: count }, (_, i) => make(i));
  const { x, z, foot } = GREAT_FALLS;
  return [
    // A skirt of cloud around each island's rock.
    ...Object.values(ISLANDS).flatMap(({ centre, half, low }) =>
      some(9, (i) => {
        const angle = ((i + rng.next()) / 9) * Math.PI * 2;
        const out = 1.02 + 0.3 * rng.next();
        return {
          x: centre.x + Math.cos(angle) * half.x * out,
          y: low - 11 - 7 * rng.next(),
          z: centre.z + Math.sin(angle) * half.z * out,
          size: 9 + 9 * rng.next(),
          flat: 0.42,
          thick: 0.5,
        };
      }),
    ),
    // Long banks that lie across the valley, further up. They open when somebody comes.
    ...some(12, (i) => ({
      x: (rng.next() - 0.5) * 130,
      y: 1 + 15 * rng.next(),
      z: -62 - i * 9,
      size: 20 + 16 * rng.next(),
      flat: 0.16,
      thick: 0.34,
      clear: 72,
    })),
    // The great falls stand in their own spray.
    ...some(9, (i) => ({
      x: x + (i - 4) * 3.4,
      y: foot + 2 + 4 * rng.next(),
      z: z + 7 + 3 * rng.next(),
      size: 7 + 4 * rng.next(),
      flat: 0.8,
      thick: 0.5,
      spray: 1,
      clear: 40,
    })),
    ...some(7, (i) => ({
      x: x + (i - 3) * 2.3,
      y: foot + 0.5 + 0.6 * rng.next(),
      z: z + 2.2 + 1.2 * rng.next(),
      size: 2.6 + 1.4 * rng.next(),
      flat: 0.62,
      thick: 0.42,
      spray: 1,
    })),
    // Banks below the shore, where the river goes.
    ...some(9, (i) => ({
      x: (rng.next() - 0.5) * 120,
      y: -20 + 9 * rng.next(),
      z: 48 + i * 12,
      size: 18 + 16 * rng.next(),
      flat: 0.2,
      thick: 0.55,
    })),
    // A breath of spray where each of the small falls comes down.
    ...(['shore', 'path', 'river'] as const).flatMap((id) => {
      const { x: at, z: down } = LANDINGS[id] as Landing;
      const level = id === 'shore' ? 0 : POOLS[id === 'path' ? 'river' : 'falls'];
      return some(4, (i) => ({
        x: at + (i - 1.5) * 0.9,
        y: level + 0.35 + 0.3 * rng.next(),
        z: down + 0.3 * rng.next(),
        size: 1.3 + 0.6 * rng.next(),
        flat: 0.7,
        thick: 0.5,
        spray: 1,
      }));
    }),
  ];
}

export interface Scenery {
  readonly group: Group;
  /** The things that aren't grown but built take their stone and wood from here. */
  readonly plants: Plants;
  /** The big tree at the start: the middle of its crown, how far it reaches, and its foot. */
  readonly elder: { readonly at: Vector3; readonly reach: number; readonly foot: number };
  setLevel(level: Level): void;
  /** Someone stands in the water here: 0 is not at all, 1 is walking fast. */
  wade(x: number, z: number, amount: number): void;
  /** What comes next: everything on this island before the rest. */
  prefer(id: WalkedId): void;
  /** Lets the islands grow for a while. Every frame, until it returns true: they're all grown. */
  grow(late: () => boolean): boolean;
  /** All that shows close by on an island, now. */
  finish(id: WalkedId): void;
  /** Every frame. */
  update(camera: Camera): void;
  dispose(): void;
}

/** The stones the water breaks on: they're wider under it than where they come out. */
const inWater = (id: WalkedId): Round[] => [
  ...ROCKS[id].map(({ x, z, scale }) => ({ x, z, radius: 1.45 * scale })),
  ...(id === 'river' ? FORD.map(({ x, z, radius }) => ({ x, z, radius: 0.7 * radius })) : []),
];

export function createScenery(
  air: Air,
  nature: Nature,
  landscape: Landscape,
  first: Level,
): Scenery {
  const { terrains, surveys, trees, standing } = landscape;
  const group = new Group();
  group.name = 'river';
  const ground = createGroundMaterial(air);
  const water = createWaterMaterial(air);
  const plants = createPlants(air, nature, first);
  const meadow = createMeadow(air);
  const own: Mesh[] = [];

  /** The land and the water of an island, as triangles. */
  const lay = (to: Group, survey: Survey, near: boolean) => {
    const { terrain } = survey;
    const { id } = terrain.island;
    const landing = LANDINGS[id];
    const meshes = [
      ...createIsland(survey, ground, near),
      createWater(water, {
        terrain,
        rocks: near && id in ROCKS ? inWater(id as WalkedId) : [],
        pool: POOLS[id],
        ...(near && landing ? { landing } : {}),
        step: near ? 0.35 : 0.9,
        columns: near ? 40 : 16,
      }),
    ];
    for (const mesh of meshes) {
      if (!mesh) continue;
      own.push(mesh);
      to.add(mesh);
    }
  };

  /** Each walked island, far and near. The others are only ever far. */
  const near = {} as Record<WalkedId, Group>;
  const far = {} as Record<WalkedId, Group>;
  const downstream: Group[] = [];
  for (const id of Object.keys(ISLANDS) as IslandId[]) {
    const distant = new Group();
    lay(distant, surveys[id], false);
    group.add(distant);
    if (!(id in ROCKS)) {
      downstream.push(distant);
      continue;
    }
    far[id as WalkedId] = distant;
    near[id as WalkedId] = new Group();
    group.add(near[id as WalkedId]);
  }
  const grown = new Set<WalkedId>();

  /** Pebbles, the stones of the path, and ferns: only as far as they can be told from the ground. */
  function* strew(
    terrain: Terrain,
    some: Record<'pebbles' | 'steps' | 'ferns', readonly Plant[]>,
  ): Slowly<void> {
    for (const kind of [0, 1, 2]) {
      yield;
      plants.scatter({
        near: `pebble-${kind}`,
        reach: ({ small }) => 28 * small,
        material: 'stone',
        all: some.pebbles
          .filter((_, i) => i % 3 === kind)
          .map((one) => ({ ...one, y: one.y - 0.03 * one.scale })),
        // They lie at the water's edge, and most of them are wet.
        own: ({ x, z }) => {
          const place = terrain.at(x, z);
          return [0.2, place.depth > -0.5 ? place.height + place.depth : DRY, 0, 0];
        },
        shadow: false,
      });
      plants.scatter({
        near: `step-${kind}`,
        reach: () => 28,
        material: 'stone',
        all: some.steps
          .filter((_, i) => i % 3 === kind)
          .map((one) => ({ ...one, y: one.y - 0.05 * one.scale })),
        own: () => [0.35, DRY, 0, 0],
        shadow: false,
      });
    }
    plants.scatter({
      near: 'fern',
      reach: ({ small: share }) => 26 * share,
      material: 'leaves',
      all: some.ferns,
      own: () => [FERN, 0.16],
      shadow: false,
    });
  }

  function* growing(id: WalkedId): Slowly<void> {
    const survey = id === 'shore' ? landscape.shore : yield* surveying(terrains[id], CLOSE_BY);
    yield;
    lay(near[id], survey, true);
    const some = yield* undergrowth(survey, standing[id].obstacles);
    yield* strew(terrains[id], some);
    yield* meadow.plant(some);
    grown.add(id);
  }
  const work = new Map(WALKED.map((id) => [id, growing(id)]));
  const finish = (id: WalkedId) => {
    const left = work.get(id);
    if (!left) return;
    atOnce(left);
    work.delete(id);
  };

  // What stands: the trees and the boulders of all the islands together, each drawn by its own
  // distance from the camera.
  const height = (id: IslandId, { x, z }: Tree) => terrains[id].height(x, z);
  const falls = createFalls(ground, water);
  plants.trees([
    ...(Object.keys(ISLANDS) as IslandId[]).flatMap((id) =>
      trees[id].map((tree) => ({ ...tree, y: height(id, tree) - 0.16 })),
    ),
    driftwood((x, z) => terrains.shore.height(x, z)),
    ...falls.trees,
  ]);
  type Rocky = Standing & { readonly kind: number; readonly level: number };
  const boulders = WALKED.flatMap((id) =>
    ROCKS[id].map((rock): Rocky => {
      const { height: foot, depth } = terrains[id].at(rock.x, rock.z);
      return {
        ...rock,
        y: foot - 2 * rock.scale * rock.sunk,
        level: depth > -0.6 ? foot + depth : DRY,
      };
    }),
  );
  /** Boulders under the edges. They're larger where nobody stands above them. */
  const rims = (Object.keys(ISLANDS) as IslandId[]).flatMap((id) => {
    if (id === 'shore') return rimStones(landscape.shore, 74);
    if (id === 'islet') return rimStones(surveys[id], 26, 1.1);
    return id in ROCKS ? rimStones(surveys[id], 52, 1.3) : rimStones(surveys[id], 14, 1.7);
  });
  const isRocky = (one: Standing): one is Rocky => 'level' in one;
  for (const kind of [0, 1, 2]) {
    plants.scatter({
      near: `boulder-${kind}`,
      far: `boulder-${kind}-far`,
      reach: ({ trees: reach }) => reach,
      close: isRocky,
      material: 'stone',
      all: [
        ...boulders.filter((stone) => stone.kind === kind),
        ...rims.filter((_, i) => i % 3 === kind).map(squat),
      ],
      own: (stone) => (isRocky(stone) ? [1, stone.level, 0.3, 0] : [1, DRY, 0.8, 0]),
      shadow: true,
    });
  }
  plants.scatter({
    near: 'bush',
    reach: () => 46,
    material: 'leaves',
    all: WALKED.flatMap((id) => standing[id].bushes).map((one) => ({ ...one, y: one.y - 0.1 })),
    own: ({ turn }) => [BUSHES[Math.floor(turn * 41) % BUSHES.length]!, 0.035],
    shadow: true,
  });
  group.add(plants.group, meadow.group, falls.group);
  finish('shore');

  const elder = TREES.shore.find(({ kind }) => kind === 'elder') as Tree;
  const foot = height('shore', elder);
  const clouds = createClouds(air, puffs());
  group.add(clouds.mesh);

  return {
    group,
    plants,
    elder: {
      at: new Vector3(elder.x, foot + 12.5 * elder.scale, elder.z),
      reach: 7 * elder.scale,
      foot,
    },
    setLevel(next) {
      const { grass, lawn, small: some, sparkles } = next;
      plants.setLevel(next);
      meadow.setShare(grass, lawn, some);
      if ('SPARKLES' in water.defines === sparkles) return;
      if (sparkles) water.defines['SPARKLES'] = '';
      else delete water.defines['SPARKLES'];
      water.needsUpdate = true;
    },
    wade: (x, z, amount) => (water.uniforms['uWade']!.value as Vector4).set(x, 0, z, amount),
    prefer(id) {
      const next = work.get(id);
      if (!next) return;
      const rest = [...work].filter(([other]) => other !== id);
      work.clear();
      for (const [key, value] of [[id, next] as const, ...rest]) work.set(key, value);
    },
    grow(late) {
      for (const [id, left] of work) {
        if (forAWhile(left, late)) work.delete(id);
        if (late()) break;
      }
      return work.size === 0;
    },
    finish,
    update(camera) {
      const { x, z } = camera.position;
      for (const id of WALKED) {
        const away = -terrains[id].rim(x, z);
        const close = grown.has(id) && away < CLOSE + (near[id].visible ? 2 : 0);
        near[id].visible = close;
        far[id].visible = !close;
      }
      for (const one of downstream) one.visible = z > HIDDEN;
      plants.update(camera);
      meadow.update(camera);
      clouds.update(camera);
    },
    dispose() {
      for (const mesh of own) mesh.geometry.dispose();
      ground.dispose();
      water.dispose();
      plants.dispose();
      meadow.dispose();
      falls.dispose();
      clouds.dispose();
    },
  };
}
