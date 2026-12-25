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
import { START } from '../content/river.ts';
import { follow, startOrbit, viewFrom, type Orbit } from '../logic/orbit.ts';
import type { QualitySetting } from '../logic/save.ts';
import { underfoot } from '../logic/sound.ts';
import { WADE, WALK, closes, walk, type Walker } from '../logic/walk.ts';
import { loadNature, loadTraveller, type Nature } from './assets.ts';
import { createAudio, type SoundSettings } from './audio.ts';
import { createInput } from './input.ts';
import { createLoop } from './loop.ts';
import { createAir } from './materials.ts';
import { createMotes, type Motes } from './motes.ts';
import {
  LEVELS,
  createGovernor,
  isPhone,
  isSoftware,
  pixelRatio,
  startQuality,
  type Quality,
} from './quality.ts';
import { createScenery, type Scenery } from './scenery.ts';
import { createShade } from './shade.ts';
import { createSky } from './sky.ts';
import { createTextures } from './textures.ts';
import { createWanderer, type Wanderer } from './wanderer.ts';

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

/** What the world shows: the title's view of the river, or the walk. */
export type WorldScene = 'title' | 'walk';

/** What the first minute teaches: the world notices when the player has done it. */
export type Lesson = 'look' | 'walk';

export interface WorldOptions {
  readonly canvas: HTMLCanvasElement;
  readonly settings: WorldSettings;
  /** Where the walk goes on, when the world before this one was lost. */
  readonly place?: Place | undefined;
  /** The first frame has been drawn. */
  onReady(): void;
  /** Its files didn't arrive. */
  onFailed(error: unknown): void;
  /** The browser took the graphics memory away. The world is dead: make another, on a new canvas. */
  onLost(): void;
  /** The player pressed Escape, or the browser gave the mouse back. */
  onPause(): void;
  /** The player has looked around, or walked, for the first time in this world. */
  onLearned(lesson: Lesson): void;
}

export interface World {
  /** Where the Wanderer is now. */
  readonly place: Place;
  /** The graphics level that's drawn now: with Auto, the one it has come to. */
  readonly quality: Quality;
  show(scene: WorldScene): void;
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

/** With reduced motion, the sky and the water still move, but slowly. */
const SLOW = 0.5;
/** From the title's view to the one behind the Wanderer, in seconds. */
const GLIDE = 2.6;
/**
 * The view behind the title, for a wide screen and for a tall one. The words take one side of it,
 * so its middle is moved over to the other: `aside` and `up` are parts of the screen.
 */
const TITLE = {
  wide: { from: new Vector3(3.4, 1.8, 17.9), to: new Vector3(-0.4, 5.4, -40), aside: 0.13, up: 0 },
  tall: { from: new Vector3(3.3, 2, 20), to: new Vector3(-0.6, 5.4, -40), aside: 0, up: 0.21 },
} as const;
/** How much of it counts as having done it: radians turned, and metres walked. */
const ENOUGH: Readonly<Record<Lesson, number>> = { look: 0.6, walk: 2 };

const startFacing = Math.atan2(START.x - START.facing.x, START.z - START.facing.z);

export function createWorld(options: WorldOptions): World {
  const { canvas, settings, onReady, onFailed, onLost, onPause, onLearned } = options;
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
  /** How far the camera has come from the title's view: 1 is behind the Wanderer. */
  let glide = 0;
  /** Set by a test, or by whoever takes pictures: the camera stays there. */
  let fixed = false;

  const software = isSoftware(String(context.getParameter(context.RENDERER)));
  const auto = createGovernor(startQuality({ phone: isPhone(), software }));
  const quality = (): Quality => (current.quality === 'auto' ? auto.quality : current.quality);

  let nature: Nature | undefined;
  let scenery: Scenery | undefined;
  let motes: Motes | undefined;
  let wanderer: Wanderer | undefined;
  const from = options.place ?? { x: START.x, z: START.z, facing: startFacing };
  let walker: Walker = { ...from, vx: 0, vz: 0 };
  let orbit: Orbit = startOrbit({ x: from.x, y: 0, z: from.z }, from.facing);
  const input = createInput(canvas, settings, onPause);
  const audio = createAudio(settings);

  const ground = (x: number, z: number) => scenery?.shore.land.terrain.height(x, z) ?? 0;
  const eye = new Vector3();
  const aim = new Vector3();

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

  /** What there is to hear from where they stand, for ears that turn with the camera. */
  const listen = () => {
    const near = scenery?.shore.land.terrain.river?.nearest(walker.x, walker.z);
    if (!near) return;
    const { place, distance } = near;
    audio.update({
      river: {
        distance: Math.max(0, distance - place.half),
        dx: place.x - walker.x,
        dz: place.z - walker.z,
      },
      yaw: orbit.yaw,
      gust: air.gust(walker.x, walker.z),
    });
  };

  const step = (delta: number) => {
    const land = scenery?.shore.land;
    if (!scenery || !land) return;
    const asked = shown === 'walk' ? input.read(delta) : undefined;
    // Ahead is where the camera looks: away from it, over the ground.
    const [sin, cos] = [Math.sin(orbit.yaw), Math.cos(orbit.yaw)];
    const { right = 0, ahead = 0, hurry = false } = asked ?? {};
    walker = walk(
      land,
      walker,
      { x: cos * right - sin * ahead, z: -sin * right - cos * ahead, hurry },
      delta,
    );
    const y = ground(walker.x, walker.z);
    orbit = follow(
      land,
      orbit,
      {
        turn: asked?.turn ?? 0,
        tilt: asked?.tilt ?? 0,
        target: { x: walker.x, y, z: walker.z },
        ...(asked?.behind ? { behind: walker.facing } : {}),
        smooth: current.smoothCamera && !current.reducedMotion,
      },
      delta,
    );
    const here = land.terrain.at(walker.x, walker.z);
    const wading = Math.max(0, here.depth);
    const speed = Math.hypot(walker.vx, walker.vz);
    if (wanderer?.update({ walker, ground: y, wading, delta, time: clock }))
      audio.step(underfoot(here), Math.min(1, 0.3 + (0.2 * speed) / WALK));
    listen();
    if (asked) {
      practise('look', Math.abs(asked.turn) + Math.abs(asked.tilt));
      practise('walk', speed * delta);
    }
    const stirs = Math.min(1, (3 * wading) / WADE) * Math.min(1, 0.3 + (0.7 * speed) / WALK);
    stirring += (stirs - stirring) * closes(0.25, delta);
    scenery.wade(walker.x, walker.z, stirring);
    shade.follow(walker.x, y, walker.z);
  };

  const view = (delta: number) => {
    if (fixed) return;
    const goal = shown === 'walk' ? 1 : 0;
    glide =
      current.reducedMotion || !ready
        ? goal
        : Math.min(1, Math.max(0, glide + ((goal * 2 - 1) * delta) / GLIDE));
    const t = glide * glide * (3 - 2 * glide);
    const { x, y, z } = viewFrom(orbit, orbit.distance);
    const title = camera.aspect < 1 ? TITLE.tall : TITLE.wide;
    camera.position.copy(eye.copy(title.from).lerp(aim.set(x, y, z), t));
    camera.lookAt(aim.copy(title.to).lerp(eye.set(orbit.x, orbit.y, orbit.z), t));
    const { clientWidth: width, clientHeight: height } = canvas;
    if (t === 1 || width === 0 || height === 0) camera.clearViewOffset();
    else {
      const left = 1 - t;
      camera.setViewOffset(
        width,
        height,
        -title.aside * width * left,
        title.up * height * left,
        width,
        height,
      );
    }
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
    scenery?.update(camera);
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
    scenery = createScenery(air, plants);
    motes = createMotes(air, scenery.elder);
    if (!isSketch()) scene.add(scenery.group, motes.points);
    wanderer = createWanderer(air, traveller);
    scene.add(wanderer.group);
    const y = ground(walker.x, walker.z);
    orbit = startOrbit({ x: walker.x, y, z: walker.z }, walker.facing);
    wanderer.place({ walker, ground: y, wading: 0, delta: 0, time: clock });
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
        /** Puts the Wanderer somewhere, with the camera behind them. */
        stand(x: number, z: number, facing: number, yaw = facing) {
          walker = { x, z, facing, vx: 0, vz: 0 };
          orbit = startOrbit({ x, y: ground(x, z), z }, yaw);
          wanderer?.place({ walker, ground: ground(x, z), wading: 0, delta: 0, time: clock });
          shade.follow(x, ground(x, z), z);
        },
        state: () => ({ walker, orbit, camera: camera.position.toArray(), quality: quality() }),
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
    show(next) {
      if (next === shown) return;
      shown = next;
      input.setActive(next === 'walk' && !paused);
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
