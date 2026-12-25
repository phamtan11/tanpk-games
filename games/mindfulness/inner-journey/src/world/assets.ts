/**
 * The files the world is made of. scripts/assets.mjs makes them. They load beside each other, and
 * one that doesn't arrive is asked for twice more before the world gives up.
 */
import {
  NoColorSpace,
  TextureLoader,
  type AnimationClip,
  type Bone,
  type BufferGeometry,
  type Material,
  type Mesh,
  type SkinnedMesh,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import leavesUrl from '../../assets/leaves.webp?url';
import natureUrl from '../../assets/nature.glb?url';
import travellerUrl from '../../assets/wanderer.glb?url';

/** How long to wait before each further try, in milliseconds. */
const WAITS = [400, 1600];

async function patiently<T>(load: () => Promise<T>): Promise<T> {
  for (const wait of WAITS) {
    try {
      return await load();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  return load();
}

/** The models keep their corners in whole millimetres. */
export const MILLIMETRE = 0.001;

export interface Nature {
  /** A shape by its name in the file. Its corners are in millimetres. */
  shape(name: string): BufferGeometry;
  /** Outlines of leaves, as distances to their edge: 0.5 is the edge itself. */
  readonly leaves: Texture;
  dispose(): void;
}

export async function loadNature(): Promise<Nature> {
  const [model, leaves] = await Promise.all([
    patiently(() => new GLTFLoader().loadAsync(natureUrl)),
    patiently(() => new TextureLoader().loadAsync(leavesUrl)),
  ]);
  leaves.colorSpace = NoColorSpace;
  leaves.flipY = false;
  leaves.anisotropy = 4;
  const shapes = new Map<string, BufferGeometry>();
  model.scene.traverse((node) => {
    const { geometry } = node as Partial<Mesh>;
    if (geometry) shapes.set(node.name, geometry);
  });
  return {
    shape(name) {
      const shape = shapes.get(name);
      if (!shape) throw new Error(`nature.glb has no ${name}`);
      return shape;
    },
    leaves,
    dispose() {
      for (const shape of shapes.values()) shape.dispose();
      leaves.dispose();
    },
  };
}

/** The Wanderer's parts, as scripts/wanderer.mjs made them. */
export interface Traveller {
  readonly root: Bone;
  readonly figure: SkinnedMesh<BufferGeometry, Material>;
  readonly lantern: Mesh<BufferGeometry, Material>;
  readonly stick: Mesh<BufferGeometry, Material>;
  readonly clips: readonly AnimationClip[];
  /** For each clip: how long it is, how fast its feet carry, and when they come down (seconds). */
  readonly gaits: Readonly<
    Record<
      string,
      { readonly seconds: number; readonly speed: number; readonly steps: readonly number[] }
    >
  >;
}

export async function loadTraveller(): Promise<Traveller> {
  const { scene, animations } = await patiently(() => new GLTFLoader().loadAsync(travellerUrl));
  const part = <T>(name: string) => {
    const found = scene.getObjectByName(name);
    if (!found) throw new Error(`wanderer.glb has no ${name}`);
    return found as T;
  };
  return {
    root: part('hips'),
    figure: part('wanderer'),
    lantern: part('lantern'),
    stick: part('stick'),
    clips: animations,
    gaits: scene.userData as Traveller['gaits'],
  };
}
