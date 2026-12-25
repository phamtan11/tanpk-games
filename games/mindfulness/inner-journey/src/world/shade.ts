/**
 * The sun, and the shadow map that goes with the Wanderer: it covers what's near, and the shaders
 * fade it out before its edge (materials.ts). It moves by whole pixels of its own, or the edges of
 * every shadow would crawl on the walk.
 */
import { DirectionalLight, Vector3 } from 'three';
import { SUN } from './materials.ts';

/** Half of what it covers across the light, and from below the Wanderer to above, in metres. */
const WIDE = 25;
const LOW = -13;
const HIGH = 15;
const AWAY = 60;

export interface Shade {
  readonly light: DirectionalLight;
  /** The side of the map in pixels, or 0 for none. */
  setSize(size: number): void;
  follow(x: number, y: number, z: number): void;
  dispose(): void;
}

export function createShade(): Shade {
  const light = new DirectionalLight();
  const { shadow } = light;
  Object.assign(shadow.camera, {
    left: -WIDE,
    right: WIDE,
    top: HIGH,
    bottom: LOW,
    near: 1,
    far: 2 * AWAY,
  });
  shadow.normalBias = 0.05;
  shadow.bias = -0.0004;
  shadow.radius = 1.6;
  const across = new Vector3(0, 1, 0).cross(SUN).normalize();
  const over = SUN.clone().cross(across);
  const middle = new Vector3();

  return {
    light,
    setSize(size) {
      light.castShadow = size > 0;
      if (size === 0 || shadow.mapSize.x === size) return;
      shadow.mapSize.set(size, size);
      shadow.map?.dispose();
      shadow.map = null;
    },
    follow(x, y, z) {
      middle.set(x, y, z);
      const { x: size } = shadow.mapSize;
      for (const [way, length] of [
        [across, 2 * WIDE],
        [over, HIGH - LOW],
      ] as const) {
        const pixel = length / size;
        const at = middle.dot(way);
        middle.addScaledVector(way, Math.round(at / pixel) * pixel - at);
      }
      light.target.position.copy(middle);
      light.position.copy(middle).addScaledVector(SUN, AWAY);
    },
    dispose: () => light.dispose(),
  };
}
