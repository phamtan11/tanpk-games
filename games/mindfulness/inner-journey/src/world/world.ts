/**
 * The 3D world: the only way in for the rest of the game, and the only place that knows Three.js.
 * The session loads this module on demand, gives it a canvas, and tells it what to show; the
 * world tells the session what happened. It reads no saved data and knows no Svelte
 * (docs/inner-journey/technical-spec.md, "Modules").
 */
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { QualitySetting } from '../logic/save.ts';
import { createLoop } from './loop.ts';
import { PIXEL_RATIO, isPhone, resolveQuality } from './quality.ts';
import { createSky } from './sky.ts';

export interface WorldSettings {
  readonly reducedMotion: boolean;
  readonly quality: QualitySetting;
}

export interface WorldOptions {
  readonly canvas: HTMLCanvasElement;
  readonly settings: WorldSettings;
  /** The first frame has been drawn. */
  onReady(): void;
  /** The browser took the graphics memory away. The world is dead: make another, on a new canvas. */
  onLost(): void;
}

export interface World {
  applySettings(settings: WorldSettings): void;
  /** Stops drawing completely. */
  pause(): void;
  resume(): void;
  /** Frees everything, the WebGL context included. */
  destroy(): void;
}

/** This browser can't give a WebGL 2 context. */
export class NoWebGLError extends Error {
  override readonly name = 'NoWebGLError';
}

/** With reduced motion, the sky and the water still move, but slowly. */
const SLOW = 0.5;

export function createWorld({ canvas, settings, onReady, onLost }: WorldOptions): World {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (!context) throw new NoWebGLError('This browser has no WebGL 2');

  const renderer = new WebGLRenderer({ canvas, context, alpha: false, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 600);
  // Towards the falls, a little above the horizon.
  camera.position.set(0, 1.6, 0);
  camera.rotation.x = 0.12;
  const sky = createSky();
  scene.add(sky.mesh);

  let current = settings;
  let ready = false;
  let paused = false;
  /** Lost or destroyed: nothing will be drawn here again. */
  let over = false;
  let clock = 0;

  const loop = createLoop((delta) => {
    clock += current.reducedMotion ? delta * SLOW : delta;
    sky.update(clock);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady();
    }
  });

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (over || clientWidth === 0 || clientHeight === 0) return;
    const quality = resolveQuality(current.quality, isPhone());
    renderer.setPixelRatio(Math.min(devicePixelRatio, PIXEL_RATIO[quality]));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    // A tall, narrow screen would see too little to the sides.
    camera.fov = camera.aspect < 1 ? 58 : 50;
    camera.updateProjectionMatrix();
    // Resizing clears the canvas. Draw at once, so it's never seen empty.
    if (ready) renderer.render(scene, camera);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const lost = () => {
    over = true;
    loop.stop();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  const start = () => {
    if (!over && !paused) loop.start();
  };
  // The shaders compile beside the page where the browser can, so the title never freezes.
  const compiled = renderer.compileAsync(scene, camera).then(start);

  return {
    applySettings(next) {
      const { quality } = current;
      current = next;
      if (next.quality !== quality) resize();
    },
    pause() {
      paused = true;
      loop.stop();
    },
    resume() {
      paused = false;
      start();
    },
    destroy() {
      over = true;
      loop.stop();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      // Three.js can't be taken down while it waits for a shader.
      void compiled.finally(() => {
        scene.clear();
        sky.dispose();
        renderer.dispose();
        // Give the context back now. Browsers allow about sixteen, and collect them when they like.
        renderer.forceContextLoss();
      });
    },
  };
}
