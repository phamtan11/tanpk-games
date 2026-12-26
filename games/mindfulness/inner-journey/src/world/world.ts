/**
 * The 3D world: the only way in for the rest of the game, and the only place that knows Three.js.
 * The session loads this module on demand, gives it a canvas, and tells it what to show; the
 * world tells the session what happened. It reads no saved data and knows no Svelte
 * (docs/inner-journey/technical-spec.md, "Modules").
 */
import {
  Frustum,
  InstancedMesh,
  Matrix4,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  type InstancedBufferGeometry,
} from 'three';
import type { AreaId, GateId } from '../content/ids.ts';
import { GREAT_FALLS, SEATS, WALKED, type WalkedId } from '../content/river.ts';
import type { Did, Shown, ThingId } from '../logic/explore.ts';
import type { Call } from '../logic/guide.ts';
import { createLandscape, type Landscape } from '../logic/landscape.ts';
import { flowing } from '../logic/light.ts';
import { createLoop } from '../logic/loop.ts';
import { nearest } from '../logic/nearby.ts';
import { follow, startOrbit, type Orbit } from '../logic/orbit.ts';
import type { Meditation } from '../logic/meditation.ts';
import type { QualitySetting } from '../logic/save.ts';
import { facing, getUp, sit } from '../logic/seat.ts';
import { NOT_PUSHING, push } from '../logic/deep.ts';
import { underfoot } from '../logic/sound.ts';
import { solved } from '../logic/stones.ts';
import { WADE, WALK, closes, walk, type Walker } from '../logic/walk.ts';
import { loadNature, loadTraveller, type Nature } from './assets.ts';
import { createAudio, type Sound, type SoundSettings } from './audio.ts';
import { createInput } from './input.ts';
import { createAir } from './materials.ts';
import { createMotes, type Motes } from './motes.ts';
import {
  LEVELS,
  createGovernor,
  isPhone,
  isSoftware,
  pixelRatio,
  rendererOf,
  startQuality,
  type Quality,
} from './quality.ts';
import { createRest, type Rest } from './rest.ts';
import { createScenery, type Scenery } from './scenery.ts';
import { createShade } from './shade.ts';
import { createShots } from './shots.ts';
import { createSky } from './sky.ts';
import { createStage, type Stage } from './stage.ts';
import { createTextures } from './textures.ts';
import { createWanderer, type Wanderer } from './wanderer.ts';
import { LOOKOUTS } from './ways.ts';

export interface WorldSettings extends SoundSettings {
  readonly reducedMotion: boolean;
  readonly quality: QualitySetting;
  readonly sensitivity: number;
  readonly invertY: boolean;
  readonly smoothCamera: boolean;
}

/** Where someone stands, and which way they face. */
export interface Place {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/**
 * What the world shows: the title's view of the river, the walk, the walk under a card, or
 * somebody who has sat down for a meditation.
 */
export type WorldScene = 'title' | 'walk' | 'card' | 'rest';

/** Where the Guide is when it's out of sight: at the edge of the screen, from -1 to 1. */
export interface Mark {
  readonly x: number;
  readonly y: number;
}

/** What the first minute teaches: the world notices when the player has done it. */
export type Lesson = 'look' | 'walk';

export interface WorldOptions {
  readonly canvas: HTMLCanvasElement;
  readonly settings: WorldSettings;
  /** Where the walk goes on. */
  readonly place: Place;
  /** How the walk stands. */
  readonly shown: Shown;
  /** The first frame has been drawn. */
  onReady(): void;
  /** Its files didn't arrive. */
  onFailed(error: unknown): void;
  /** The browser took the graphics memory away. The world is dead: make another, on a new canvas. */
  onLost(): void;
  /** The player pressed Escape, or the browser gave the mouse back. */
  onPause(): void;
  /** The player asks for the menu, with its key. */
  onMenu(): void;
  /** The player has looked around, or walked, for the first time in this world. */
  onLearned(lesson: Lesson): void;
  /** The walk has come to an area. */
  onArea(area: AreaId): void;
  /** Something can be used now, or nothing can. */
  onNear(thing: ThingId | undefined): void;
  /** The player uses it, with the key. */
  onUse(thing: ThingId): void;
  /** The Guide comes. If it speaks, it stays until `hush`. */
  onCall(call: Call): void;
  /** A gate opens and the camera goes to see it, or it's back. */
  onWatch(gate: GateId | undefined): void;
  /** They keep walking into water that's too deep, on an island where it can be crossed. */
  onDeep(area: 'river' | 'falls'): void;
  /** The Guide has gone out of sight, or come into it. */
  onMark(mark: Mark | undefined): void;
}

export interface World {
  /** Where the Wanderer is now. */
  readonly place: Place;
  /** The graphics level that's drawn now: with Auto, the one it has come to. */
  readonly quality: Quality;
  /** There's no graphics chip to draw it: about a picture a second. */
  readonly software: boolean;
  show(scene: WorldScene): void;
  /** The walk stands differently now, by something the player did. */
  set(shown: Shown, did?: Did): void;
  /** Lets one note be heard, for someone who's choosing how loud things are. */
  sample(): void;
  /**
   * How the meditation or the ending stands that's on now. It says so again whenever its clock has
   * moved: the world shows it, and counts nothing itself.
   */
  sit(one: Meditation | undefined): void;
  /** The Guide's line has been read. */
  hush(): void;
  /** The player has seen enough of a gate that opens. */
  skip(): void;
  /** The touch stick: how far to the right and ahead it's pushed, each from -1 to 1. */
  steer(right: number, ahead: number): void;
  applySettings(settings: WorldSettings): void;
  /** Stops drawing completely. */
  pause(): void;
  resume(): void;
  /** Frees everything, the WebGL context included. */
  destroy(): void;
}

/**
 * For the tests of what the game does, on machines without a GPU: only the sky and the Wanderer
 * are drawn, and coarsely.
 */
const isSketch = () => __TANPK_E2E__ && '__TANPK_INNER_SKETCH__' in globalThis;

/** This browser can't give a WebGL 2 context. */
export class NoWebGLError extends Error {
  override readonly name = 'NoWebGLError';
}

/** How long the islands may grow between two frames, in milliseconds. */
const GROW = 2.5;
/** With reduced motion, the sky and the water still move, but slowly. */
const SLOW = 0.5;
/** How much of it counts as having done it: radians turned, and metres walked. */
const ENOUGH: Readonly<Record<Lesson, number>> = { look: 0.6, walk: 2 };

/** How long it takes to get used to a gate that opens, before it can be skipped, in seconds. */
const LOOK = 0.4;
/** Where falling water is heard, and how mighty it is. */
const FALLING = [
  { x: 1.6, z: -26.8, mighty: 0.36 },
  { x: 3.3, z: -67.4, mighty: 0.4 },
  { x: 1.1, z: -115.2, mighty: 0.42 },
  { x: GREAT_FALLS.x, z: GREAT_FALLS.z + 4, mighty: 1 },
] as const;
/** How many birds there are on each island. They're quiet at dusk. */
const BIRDS: Readonly<Record<WalkedId, number>> = {
  shore: 1,
  path: 1,
  river: 0.6,
  islet: 0.5,
  falls: 0.12,
};

/** What's heard when the player has done something. */
function soundOf(did: Did): Sound | undefined {
  switch (did.kind) {
    case 'found':
      return 'found';
    case 'touched':
      if (did.touch === 'solved') return 'stones';
      if (did.touch === 'nothing') return undefined;
      return did.touch === 'right' ? did.id : 'wrong';
    case 'turned':
      if (did.solved) return 'light';
      return did.lit > 2 ? 'turn3' : did.lit > 1 ? 'turn2' : 'turn1';
    case 'sat':
      return 'sit';
    case 'looked':
    case 'waits':
      return undefined;
  }
}

export function createWorld(options: WorldOptions): World {
  const { canvas, settings, onReady, onFailed, onLost, onPause, onMenu, onLearned } = options;
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (!context) throw new NoWebGLError('This browser has no WebGL 2');

  const renderer = new WebGLRenderer({ canvas, context, alpha: false, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 600);
  const textures = createTextures();
  const air = createAir(textures);
  const sky = createSky(air);
  scene.add(sky.mesh);

  const shade = createShade();
  scene.add(shade.light, shade.light.target);

  let current = settings;
  let ready = false;
  let paused = false;
  /** Lost or destroyed: nothing will be drawn here again. */
  let over = false;
  let clock = 0;
  let shown: WorldScene = 'title';
  /** Set by a test, or by whoever takes pictures: the camera stays there. */
  let fixed = false;

  const software = isSoftware(rendererOf(context));
  const auto = createGovernor(startQuality({ phone: isPhone(), software }));
  const quality = (): Quality => (current.quality === 'auto' ? auto.quality : current.quality);

  let nature: Nature | undefined;
  let landscape: Landscape | undefined;
  let scenery: Scenery | undefined;
  let stage: Stage | undefined;
  let state = options.shown;
  let rest: Rest | undefined;
  /** The meditation that's on, and since when they've been on their way to sit down. */
  let sitting: Meditation | undefined;
  let since = 0;
  let motes: Motes | undefined;
  let wanderer: Wanderer | undefined;
  const from = options.place;
  let walker: Walker = { ...from, vx: 0, vz: 0 };
  /** How far they've sat down, 0 to 1. */
  let seated = 0;
  let orbit: Orbit = startOrbit({ x: from.x, y: 0, z: from.z }, from.facing);
  const input = createInput(canvas, settings, onPause, onMenu);
  const audio = createAudio(settings);

  const ground = (x: number, z: number) => landscape?.valley.height(x, z) ?? 0;
  const feet = new Vector3();
  const shots = createShots({
    camera,
    canvas,
    // The land alone: a view doesn't rise because someone built stairs there.
    ground: (x, z) => landscape?.valley.ground(x, z) ?? 0,
    still: () => current.reducedMotion,
    rest: (shot) => rest?.view(shot, camera.aspect < 1),
    beside: () => shown === 'rest' && rest?.beside === true,
    // Out of sight, the island there can grow all at once.
    onDark: (shot) => {
      const island = shot === 'walk' && landscape?.valley.island(walker.x, walker.z);
      if (island && !isSketch()) scenery?.finish(island);
    },
  });

  /** How much they stir the water, eased. */
  let stirring = 0;
  /** What the player has done of each lesson, until it's enough. */
  const done = new Map<Lesson, number>([
    ['look', 0],
    ['walk', 0],
  ]);
  const practise = (lesson: Lesson, more: number) => {
    const sofar = done.get(lesson);
    if (sofar === undefined || more === 0) return;
    done.set(lesson, sofar + more);
    if (sofar + more < ENOUGH[lesson]) return;
    done.delete(lesson);
    onLearned(lesson);
  };

  /**
   * What there is to hear from where they stand, for ears that turn with the camera. Somebody who
   * watches a leaf go is with the leaf.
   */
  const listen = () => {
    if (!landscape) return;
    const { x, z } = rest?.ears ?? walker;
    const on = landscape.valley.island(x, z) ?? island;
    // The islet has no water of its own, but the river is across from it.
    const course = landscape.terrains[on === 'islet' ? 'river' : on].river;
    if (!course) return;
    const { place, distance } = course.nearest(x, z);
    const falls = FALLING.map((one) => ({
      dx: one.x - x,
      dz: one.z - z,
      distance: Math.hypot(one.x - x, one.z - z),
      mighty: one.mighty,
    })).reduce((a, b) => (b.mighty / (1 + b.distance) > a.mighty / (1 + a.distance) ? b : a));
    audio.update({
      river: { distance: Math.max(0, distance - place.half), dx: place.x - x, dz: place.z - z },
      falls,
      birds: BIRDS[on],
      yaw: Math.atan2(camera.matrixWorld.elements[8]!, camera.matrixWorld.elements[10]!),
      gust: air.gust(x, z),
      mood: sitting?.kind === 'ending' ? 'ending' : on === 'islet' ? 'river' : on,
      // The breath has notes of its own: nothing else plays over them.
      music: sitting?.kind !== 'breathing' || sitting.state === 'ready',
    });
  };

  /** The island that was last underfoot, and the thing at hand. */
  let island: WalkedId = 'shore';
  let area: AreaId | undefined;
  let near: ThingId | undefined;
  /** The gate that's being watched, and since when. */
  let watching: { readonly gate: GateId; seconds: number } | undefined;

  /** The player has the Wanderer in their hands: nothing else is on. */
  const free = () => shown === 'walk' && !watching && seated === 0;
  const reachFor = (thing: ThingId | undefined) => {
    if (thing === near) return;
    near = thing;
    options.onNear(thing);
  };
  let pushing = NOT_PUSHING;
  /** How far ahead the water is looked at, in metres. */
  const AHEAD = 0.7;
  /** Tells whoever keeps walking into deep water, `x` and `z` being the way they want to go. */
  const fathom = (x: number, z: number, delta: number) => {
    if (!landscape || (area !== 'river' && area !== 'falls')) return;
    const size = Math.hypot(x, z);
    const wants = size > 0.3;
    const next = push(
      pushing,
      {
        wants,
        speed: wants ? (walker.vx * x + walker.vz * z) / size : 0,
        deep:
          wants &&
          landscape.valley.at(walker.x + (AHEAD * x) / size, walker.z + (AHEAD * z) / size).depth >
            WADE,
      },
      delta,
    );
    pushing = next.pushing;
    if (next.says) options.onDeep(area);
  };
  const stopWatching = () => {
    if (!watching) return;
    watching = undefined;
    if (shown === 'walk') shots.go('walk');
    options.onWatch(undefined);
  };
  /** Goes to see a gate open. */
  const watch = (gate: GateId) => {
    watching = { gate, seconds: 0 };
    reachFor(undefined);
    shots.go(gate);
    options.onWatch(gate);
  };

  const step = (delta: number) => {
    if (!scenery || !landscape) return;
    const { land, valley } = landscape;
    const asked = shown === 'walk' ? input.read(delta) : undefined;
    if (watching) {
      watching.seconds += delta;
      const enough = watching.seconds > LOOKOUTS[watching.gate].seconds;
      if (enough || (asked?.use && watching.seconds > LOOK)) {
        if (!enough) stage?.hurry();
        stopWatching();
      }
    }
    const walking = free() ? asked : undefined;
    // Ahead is where the camera looks: away from it, over the ground.
    const [sin, cos] = [Math.sin(orbit.yaw), Math.cos(orbit.yaw)];
    const { right = 0, ahead = 0, hurry = false } = walking ?? {};
    const wish = { x: cos * right - sin * ahead, z: -sin * right - cos * ahead, hurry };
    if (shown === 'rest' && sitting) {
      ({ walker, seated, since } = sit(
        land,
        { walker, seated, since },
        SEATS[sitting.kind],
        delta,
      ));
      const shot = rest?.shot(current.reducedMotion);
      if (shot) shots.go(shot);
    } else if (seated > 0) {
      seated = getUp(seated, delta);
    } else {
      walker = walk(land, walker, wish, delta);
    }
    const here = valley.at(walker.x, walker.z);
    const y = here.height;
    orbit = follow(
      land,
      orbit,
      {
        turn: walking?.turn ?? 0,
        tilt: walking?.tilt ?? 0,
        target: { x: walker.x, y, z: walker.z },
        ...(walking?.behind ? { behind: walker.facing } : {}),
        smooth: current.smoothCamera && !current.reducedMotion,
      },
      delta,
    );
    island = valley.island(walker.x, walker.z) ?? island;
    const wading = Math.max(0, here.depth);
    const speed = Math.hypot(walker.vx, walker.vz);
    if (
      wanderer?.update({
        walker,
        ground: y,
        wading,
        delta,
        time: clock,
        found: state.found.length,
        seated,
        breath: rest?.breath,
      })
    )
      audio.step(underfoot(here), Math.min(1, 0.3 + (0.2 * speed) / WALK));
    listen();
    if (walking) {
      practise('look', Math.abs(walking.turn) + Math.abs(walking.tilt));
      practise('walk', speed * delta);
      const now = island === 'islet' ? 'river' : island;
      if (now !== area) {
        area = now;
        options.onArea(now);
      }
      fathom(wish.x, wish.z, delta);
      reachFor(nearest(state.things, { ...walker, wet: wading > 0 }, near)?.id);
      if (walking.use && near) options.onUse(near);
    }
    const stirs = Math.min(1, (3 * wading) / WADE) * Math.min(1, 0.3 + (0.7 * speed) / WALK);
    stirring += (stirs - stirring) * closes(0.25, delta);
    const ripple = rest?.ripple;
    if (ripple) scenery.wade(ripple.x, ripple.z, ripple.much);
    else scenery.wade(walker.x, walker.z, stirring);
    const { x, y: high, z } = shots.centre(feet.set(walker.x, y, walker.z));
    shade.follow(x, high, z);
  };

  const view = (delta: number) => {
    if (!fixed) shots.update(ready ? delta : 0, orbit);
    camera.updateMatrixWorld();
    air.day.turn(camera.position.z);
  };

  /** The mark at the screen's edge that says where the Guide is, while it's out of sight. */
  let marked: Mark | undefined;
  const seen = new Vector3();
  const mark = () => {
    const at = free() ? stage?.guide : undefined;
    let next: Mark | undefined;
    if (at) {
      seen.copy(at).project(camera);
      const behind = seen.z > 1;
      if (behind || Math.abs(seen.x) > 1 || Math.abs(seen.y) > 1) {
        // Behind the camera, everything is mirrored.
        const [x, y] = behind ? [-seen.x, -seen.y] : [seen.x, seen.y];
        const most = Math.max(Math.abs(x), Math.abs(y), 0.001);
        // It moves by whole hundredths, so that it isn't told about every frame.
        const round = (value: number) => Math.round((100 * value) / most) / 100;
        next = { x: round(x), y: round(y) };
      }
    }
    if (next?.x === marked?.x && next?.y === marked?.y) return;
    marked = next;
    options.onMark(next);
  };

  const loop = createLoop((delta) => {
    if (current.quality === 'auto' && ready && !fixed) {
      if (auto.frame(delta)) applyLevel();
      if (auto.listening) return;
    }
    clock += current.reducedMotion ? delta * SLOW : delta;
    air.uniforms.uTime.value = clock;
    step(delta);
    view(delta);
    if (stage) rest?.update({ delta, camera, glows: stage.glows, still: current.reducedMotion });
    stage?.update({
      delta,
      time: clock,
      camera,
      walker,
      still: current.reducedMotion,
      walking:
        free() && area
          ? {
              x: walker.x,
              z: walker.z,
              area,
              heard: state.heard,
              trying: {
                stones: !solved(state.stones),
                light: state.gates.includes('bridge') && !flowing(state.turns).solved,
              },
            }
          : undefined,
    });
    mark();
    if (!isSketch()) {
      const until = performance.now() + GROW;
      scenery?.grow(() => performance.now() > until);
      scenery?.update(camera);
    }
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady();
    }
  });

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (over || clientWidth === 0 || clientHeight === 0) return;
    const ratio = isSketch()
      ? 0.2
      : pixelRatio(LEVELS[quality()], clientWidth, clientHeight, devicePixelRatio);
    renderer.setPixelRatio(ratio);
    renderer.setSize(clientWidth, clientHeight, false);
    motes?.resize(clientHeight, ratio);
    camera.aspect = clientWidth / clientHeight;
    // A tall, narrow screen would see too little to the sides.
    camera.fov = camera.aspect < 1 ? 58 : 50;
    camera.updateProjectionMatrix();
    // Resizing clears the canvas. Draw at once, so it's never seen empty.
    if (ready) renderer.render(scene, camera);
  };
  /** Everything the graphics level decides. */
  const applyLevel = () => {
    const level = LEVELS[quality()];
    shade.setSize(level.shadows);
    scenery?.setLevel(level);
    motes?.setCount(level.motes);
    resize();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const lost = () => {
    over = true;
    loop.stop();
    input.setActive(false);
    audio.pause();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  const start = () => {
    if (!over && !paused && scenery) loop.start();
  };

  const build = async () => {
    const [plants, traveller] = await Promise.all([loadNature(), loadTraveller()]);
    nature = plants;
    if (over) return;
    landscape = createLandscape((gate) => state.gates.includes(gate));
    island = landscape.valley.island(walker.x, walker.z) ?? 'shore';
    scenery = createScenery(air, plants, landscape, LEVELS[quality()]);
    scenery.prefer(island);
    stage = createStage({
      air,
      plants: scenery.plants,
      landscape,
      onCall: options.onCall,
      onStone: (id) => audio.play(id),
    });
    stage.set(state, true);
    rest = createRest(air, landscape);
    rest.set(sitting);
    if (sitting && shown === 'rest') {
      // The picture was lost while they sat: they still do.
      const { x, z, towards } = SEATS[sitting.kind];
      walker = { x, z, facing: facing({ x, z }, towards), vx: 0, vz: 0 };
      seated = 1;
    }
    motes = createMotes(air, scenery.elder);
    if (!isSketch()) scene.add(scenery.group, motes.points, stage.group, rest.group);
    wanderer = createWanderer(air, traveller);
    scene.add(wanderer.group);
    const y = ground(walker.x, walker.z);
    orbit = startOrbit({ x: walker.x, y, z: walker.z }, walker.facing);
    wanderer.place({
      walker,
      ground: y,
      wading: 0,
      delta: 0,
      time: clock,
      found: state.found.length,
      seated,
    });
    const shot = shown === 'rest' ? rest.shot(current.reducedMotion) : undefined;
    if (shot) shots.go(shot, true);
    shade.follow(walker.x, y, walker.z);
    applyLevel();
    // The shaders compile beside the page where the browser can, so the title never freezes.
    await renderer.compileAsync(scene, camera);
    start();
  };
  const built = build().catch((error: unknown) => {
    if (!over) onFailed(error);
  });

  if (__TANPK_E2E__) {
    Object.assign(globalThis, {
      __TANPK_INNER__: {
        scene,
        /** Draws the same picture again, to see how long it takes. */
        draw: () => renderer.render(scene, camera),
        /** Holds the camera somewhere, or lets go of it. */
        look(from_?: [number, number, number], to: [number, number, number] = [0, 0, 0], fov = 50) {
          fixed = from_ !== undefined;
          camera.clearViewOffset();
          if (!from_) return resize();
          camera.position.set(...from_);
          camera.lookAt(...to);
          camera.fov = fov;
          camera.updateProjectionMatrix();
        },
        /** Shows the walk in another state, without anything having happened. */
        show(next: Partial<Shown>) {
          state = { ...state, ...next };
          stage?.set(state, true);
        },
        /** Lets everything grow at once. */
        grow: () => WALKED.forEach((id) => scenery?.finish(id)),
        /** Puts the Wanderer somewhere, with the camera behind them. */
        stand(x: number, z: number, facing: number, yaw = facing, sits = 0) {
          shown = 'walk';
          seated = sits;
          shots.go('walk', true);
          walker = { x, z, facing, vx: 0, vz: 0 };
          orbit = startOrbit({ x, y: ground(x, z), z }, yaw);
          wanderer?.place({
            walker,
            ground: ground(x, z),
            wading: 0,
            delta: 0,
            time: clock,
            found: state.found.length,
            seated,
          });
          shade.follow(x, ground(x, z), z);
        },
        state: () => ({
          walker,
          orbit,
          camera: camera.position.toArray(),
          quality: quality(),
          shot: shots.shot,
          seated,
          near,
          lit: state.stones.lit,
          turns: state.turns,
        }),
        info: () => ({ ...renderer.info.render, memory: { ...renderer.info.memory } }),
        sound: () => audio.state(),
        /** The triangles the camera sees, by what they belong to. */
        parts() {
          const seen = new Frustum().setFromProjectionMatrix(
            new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
          );
          const parts: Record<string, number> = {};
          scene.traverseVisible((one) => {
            if (!(one instanceof Mesh) || (one.frustumCulled && !seen.intersectsObject(one)))
              return;
            const { index, attributes, instanceCount } = one.geometry as InstancedBufferGeometry;
            const many =
              one instanceof InstancedMesh
                ? one.count
                : Number.isFinite(instanceCount)
                  ? instanceCount
                  : 1;
            const name = one.name.split(/[ -]/)[0] || 'other';
            const corners = index?.count ?? attributes['position']?.count ?? 0;
            parts[name] = (parts[name] ?? 0) + (corners / 3) * (many ?? 1);
          });
          return parts;
        },
      },
    });
  }

  return {
    get place() {
      const { x, z, facing } = walker;
      return { x, z, facing };
    },
    get quality() {
      return quality();
    },
    software,
    show(next) {
      if (next === shown) return;
      const sat = shown === 'rest';
      shown = next;
      input.setActive(next === 'walk' && !paused);
      if (next !== 'walk') reachFor(undefined);
      if (next === 'title') {
        stopWatching();
        // Coming back to the walk is arriving again.
        area = undefined;
        shots.go('title');
      } else if (next === 'rest') {
        stopWatching();
        const shot = rest?.shot(current.reducedMotion);
        if (shot) shots.go(shot);
      } else if (sat || shots.shot === 'title') {
        // They get up with the camera behind them, whichever way it looked before.
        if (sat) {
          const { x, z } = walker;
          orbit = startOrbit({ x, y: ground(x, z), z }, walker.facing);
        }
        shots.go('walk');
      }
    },
    sit(next) {
      if (next?.kind === 'leaf' && next.state === 'active' && sitting?.state === 'ready') {
        audio.play('release');
      }
      if (next && !sitting) since = 0;
      sitting = next;
      rest?.set(next);
    },
    set(next, did) {
      const opened = next.gates.filter((gate) => !state.gates.includes(gate));
      state = next;
      stage?.set(next, false);
      const sound = did && soundOf(did);
      if (sound) audio.play(sound);
      // The one that lies ahead, if a save opens more than one.
      const last = opened.at(-1);
      if (!last) return;
      audio.play('gate');
      if (shown !== 'title') watch(last);
    },
    hush: () => stage?.hush(),
    sample: () => audio.play('leaf'),
    skip() {
      if (!watching) return;
      stage?.hurry();
      stopWatching();
    },
    steer: (right, ahead) => input.steer(right, ahead),
    applySettings(next) {
      const before = quality();
      current = next;
      input.applySettings(next);
      audio.applySettings(next);
      if (quality() !== before) applyLevel();
    },
    pause() {
      paused = true;
      input.setActive(false);
      loop.stop();
      audio.pause();
    },
    resume() {
      paused = false;
      auto.rest();
      input.setActive(shown === 'walk');
      audio.resume();
      start();
    },
    destroy() {
      over = true;
      loop.stop();
      input.dispose();
      audio.dispose();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      // Three.js can't be taken down while it waits for a shader.
      void built.finally(() => {
        scene.clear();
        wanderer?.dispose();
        rest?.dispose();
        stage?.dispose();
        scenery?.dispose();
        motes?.dispose();
        nature?.dispose();
        sky.dispose();
        shade.dispose();
        textures.dispose();
        renderer.dispose();
        // Give the context back now. Browsers allow about sixteen, and collect them when they like.
        renderer.forceContextLoss();
      });
    },
  };
}
