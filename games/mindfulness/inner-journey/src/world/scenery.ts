/**
 * The river and everything that stands along it: the shore, finished, and the islands further up,
 * as they're seen from there. It puts together what the map (content/river.ts) and the planting
 * (logic/planting.ts) say, and keeps no rules of its own.
 */
import { Group, Vector3, type Camera, type InstancedMesh, type Mesh, type Vector4 } from 'three';
import {
  DRIFTWOOD,
  GREAT_FALLS,
  ISLANDS,
  SHORE_ROCKS,
  SHORE_TREES,
  type IslandId,
} from '../content/river.ts';
import { createRng } from '../logic/noise.ts';
import { plantShore, rimStones, woods, type Plant, type Shore } from '../logic/planting.ts';
import { createSurvey, type Survey } from '../logic/survey.ts';
import { createTerrain } from '../logic/terrain.ts';
import type { Nature } from './assets.ts';
import { createClouds, type Puff } from './clouds.ts';
import { createFalls } from './falls.ts';
import { createGroundMaterial, createIsland } from './ground.ts';
import type { Air } from './materials.ts';
import { createMeadow } from './meadow.ts';
import { ink } from './palette.ts';
import { createPlants, type Standing } from './plants.ts';
import type { Level } from './quality.ts';
import { createWater, createWaterMaterial } from './water.ts';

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
/** The islands that are only seen from the shore, and how many places for a tree each has. */
const FAR = Object.entries({
  path: 420,
  river: 420,
  islet: 90,
  falls: 420,
  below: 110,
  beyond: 200,
} satisfies Record<Exclude<IslandId, 'shore'>, number>) as [Exclude<IslandId, 'shore'>, number][];
/** Where the small falls from the next island land in the shore's lagoon. */
const LANDING = { x: 1.6, z: -26.4, radius: 3.6 } as const;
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

/** Boulders under the edges of the islands further up. */
const farRims = (surveys: Readonly<Record<IslandId, Survey>>): Plant[] =>
  FAR.flatMap(([id, places]) => rimStones(surveys[id], places > 400 ? 34 : 14, 1.7));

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
    // Long banks that lie across the valley, further up.
    ...some(12, (i) => ({
      x: (rng.next() - 0.5) * 130,
      y: 1 + 15 * rng.next(),
      z: -62 - i * 9,
      size: 20 + 16 * rng.next(),
      flat: 0.16,
      thick: 0.34,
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
    // A breath of spray where the small falls come down.
    ...some(4, (i) => ({
      x: LANDING.x + (i - 1.5) * 0.9,
      y: 0.35 + 0.3 * rng.next(),
      z: LANDING.z + 0.3 * rng.next(),
      size: 1.3 + 0.6 * rng.next(),
      flat: 0.7,
      thick: 0.5,
      spray: 1,
    })),
  ];
}

export interface Scenery {
  readonly group: Group;
  readonly shore: Shore;
  /** The big tree at the start: the middle of its crown, how far it reaches, and its foot. */
  readonly elder: { readonly at: Vector3; readonly reach: number; readonly foot: number };
  setLevel(level: Level): void;
  /** Someone stands in the water here: 0 is not at all, 1 is walking fast. */
  wade(x: number, z: number, amount: number): void;
  /** Every frame. */
  update(camera: Camera): void;
  dispose(): void;
}

export function createScenery(air: Air, nature: Nature): Scenery {
  const group = new Group();
  group.name = 'river';
  const ground = createGroundMaterial(air);
  const water = createWaterMaterial(air);
  const plants = createPlants(air, nature);
  const own: Mesh[] = [];
  const put = (...meshes: (Mesh | undefined)[]) => {
    for (const mesh of meshes) if (mesh) group.add(mesh);
  };

  const surveys = {} as Record<IslandId, Survey>;
  for (const [id, island] of Object.entries(ISLANDS) as [IslandId, (typeof ISLANDS)[IslandId]][]) {
    const near = id === 'shore';
    const survey = createSurvey(
      createTerrain(island),
      near ? { around: 264, rings: 70 } : { around: 96, rings: 26 },
    );
    surveys[id] = survey;
    const land = createIsland(survey, ground);
    const stream = createWater(water, {
      terrain: survey.terrain,
      rocks: near ? SHORE_ROCKS : [],
      pool: POOLS[id],
      ...(near ? { landing: LANDING } : {}),
      step: near ? 0.35 : 0.9,
      columns: near ? 40 : 16,
    });
    own.push(land);
    if (stream) own.push(stream);
    put(land, stream);
  }

  // The shore, close by.
  const survey = surveys.shore;
  const shore = plantShore(survey);
  const { terrain } = shore.land;
  /** What the lowest level has less of. They stand in no order, so any part of them is spread evenly. */
  const small: { readonly mesh: InstancedMesh; readonly all: number }[] = [];
  const strew = (mesh: InstancedMesh | undefined) => {
    if (mesh) small.push({ mesh, all: mesh.count });
    return mesh;
  };
  const at = (x: number, z: number) => terrain.height(x, z);
  put(
    ...plants.trees(
      [...SHORE_TREES.map((tree) => ({ ...tree, y: at(tree.x, tree.z) - 0.14 })), driftwood(at)],
      true,
    ),
  );
  const stones = SHORE_ROCKS.map((rock): Standing & { kind: number; level: number } => {
    const { height, depth } = terrain.at(rock.x, rock.z);
    return {
      ...rock,
      y: height - 2 * rock.scale * rock.sunk,
      level: depth > -0.6 ? height + depth : DRY,
    };
  });
  for (const kind of [0, 1, 2]) {
    put(
      plants.add({
        shape: `boulder-${kind}`,
        material: 'stone',
        all: stones.filter((stone) => stone.kind === kind),
        own: (stone) => [1, (stone as (typeof stones)[number]).level, 0.3, 0],
        shadow: true,
      }),
      plants.add({
        shape: `boulder-${kind}-far`,
        material: 'stone',
        all: [...shore.rim, ...farRims(surveys)].filter((_, i) => i % 3 === kind).map(squat),
        own: () => [1, DRY, 0.8, 0],
        shadow: false,
      }),
      strew(
        plants.add({
          shape: `pebble-${kind}`,
          material: 'stone',
          all: shore.pebbles
            .filter((_, i) => i % 3 === kind)
            .map((one) => ({ ...one, y: one.y - 0.03 * one.scale })),
          // They lie at the water's edge, and most of them are wet.
          own: ({ x, z }) => {
            const place = terrain.at(x, z);
            return [0.2, place.depth > -0.5 ? place.height + place.depth : DRY, 0, 0];
          },
          shadow: false,
        }),
      ),
      plants.add({
        shape: `step-${kind}`,
        material: 'stone',
        all: shore.steps
          .filter((_, i) => i % 3 === kind)
          .map((one) => ({ ...one, y: one.y - 0.05 * one.scale })),
        own: () => [0.35, DRY, 0, 0],
        shadow: false,
      }),
    );
  }
  put(
    strew(
      plants.add({
        shape: 'fern',
        material: 'leaves',
        all: shore.ferns,
        own: () => [FERN, 0.16],
        shadow: false,
      }),
    ),
    plants.add({
      shape: 'bush',
      material: 'leaves',
      all: shore.bushes.map((one) => ({ ...one, y: one.y - 0.1 })),
      own: ({ turn }) => [BUSHES[Math.floor(turn * 41) % BUSHES.length]!, 0.035],
      shadow: true,
    }),
  );
  const meadow = createMeadow(air, shore);
  group.add(meadow.group);

  // The islands further up, seen through the mist, and the great falls behind them all.
  const falls = createFalls(ground, water);
  group.add(falls.group);
  const far = FAR.flatMap(([id, places]) =>
    woods(surveys[id], places).map((tree) => ({
      ...tree,
      y: surveys[id].at(tree.x, tree.z).height - 0.2,
    })),
  );
  // Up the river and down it apart: nobody sees both at once.
  put(...plants.trees([...falls.trees, ...far.filter(({ z }) => z < 0)], false));
  put(
    ...plants.trees(
      far.filter(({ z }) => z > 0),
      false,
    ),
  );

  const elder = SHORE_TREES.find(({ kind }) => kind === 'elder') as (typeof SHORE_TREES)[number];
  const clouds = createClouds(air, puffs());
  group.add(clouds.mesh);

  return {
    group,
    shore,
    elder: {
      at: new Vector3(elder.x, at(elder.x, elder.z) + 12.5 * elder.scale, elder.z),
      reach: 7 * elder.scale,
      foot: at(elder.x, elder.z),
    },
    setLevel({ grass, small: some, sparkles }) {
      meadow.setShare(grass, some);
      for (const { mesh, all } of small) mesh.count = Math.ceil(all * some);
      if ('SPARKLES' in water.defines === sparkles) return;
      if (sparkles) water.defines['SPARKLES'] = '';
      else delete water.defines['SPARKLES'];
      water.needsUpdate = true;
    },
    wade: (x, z, amount) => (water.uniforms['uWade']!.value as Vector4).set(x, 0, z, amount),
    update: (camera) => meadow.update(camera),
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
