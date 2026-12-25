/**
 * The Wanderer: a small hooded figure with a paper lantern. The skeleton and its movements come
 * from a CC0 character (scripts/wanderer.mjs); the cloak is cloth (cloak.ts), and so in a way is
 * the lantern, which swings from its stick. The arm that holds it follows its own rules, on top
 * of the walk: it stays out to the side, where the player can always see the light.
 */
import {
  AdditiveBlending,
  AnimationMixer,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type AnimationAction,
  type Bone,
  type Object3D,
  type SkinnedMesh,
} from 'three';
import { WALK, closes, type Walker } from '../logic/walk.ts';
import type { Traveller } from './assets.ts';
import { createCloak } from './cloak.ts';
import {
  FRAGMENT_AIR,
  createShadow,
  createSurface,
  type Air,
  type SurfaceOptions,
} from './materials.ts';
import { ink } from './palette.ts';

const SPACE = 'vPlace';

const options = {
  name: 'wanderer',
  uniforms: {
    /** By the numbers in scripts/wanderer.mjs. */
    uParts: {
      value: [
        // Cloth, tunic, leather, wrap, hollow.
        ink('teal', 'river', 0.12),
        ink('earth', 'teal', 0.45).multiplyScalar(0.72),
        ink('earth', 'night', 0.6),
        ink('earth', 'gold', 0.1).multiplyScalar(0.62),
        ink('night').multiplyScalar(0.2),
        // Trim, wood, paper, face, scarf.
        ink('gold', 'mist', 0.2).multiplyScalar(0.85),
        ink('earth', 'night', 0.55),
        ink('gold', 'mist', 0.45),
        ink('earth', 'night', 0.6).multiplyScalar(0.3),
        ink('mist', 'earth', 0.42).multiplyScalar(0.62),
      ],
    },
  },
  parameters: { side: DoubleSide },
  vertexHead: /* glsl */ `
attribute vec4 color;
varying vec3 ${SPACE};
varying float vOpen;
flat varying float vPart;
`,
  vertex: /* glsl */ `
  // In the figure's own space, so the weave doesn't swim over it on the walk.
  ${SPACE} = position * 0.001;
  vPart = color.r * 255.0;
  vOpen = color.g;
`,
  fragmentHead: /* glsl */ `
uniform vec3 uParts[10];
varying vec3 ${SPACE};
varying float vOpen;
flat varying float vPart;
`,
  fragment: /* glsl */ `
  if (notTooNear(vWorld) < grain(gl_FragCoord.xy)) discard;
  int part = int(vPart + 0.5);
  if (!gl_FrontFacing) normalAt = -normalAt;
  vec4 weave = texture2D(uNoise, ${SPACE}.xy * 1.9 + ${SPACE}.zz * vec2(1.1, 0.7));
  colour = uParts[part] * (0.82 + 0.26 * weave.g + 0.16 * (weave.r - 0.5));
  open = vOpen;
  if (part == 7) {
    // Paper with a flame behind it: brightest in the middle, with the folds drawn on it.
    float middle = smoothstep(0.12, 0.0, abs(${SPACE}.y + 0.212));
    float fold = 0.8 + 0.2 * sin(${SPACE}.y * 451.0);
    glow = mix(uParts[7], uLanternLight, 0.45) * (0.24 + 0.5 * middle) * fold * uLantern.w;
    colour *= 0.6;
    thin = 0.5;
  }
  // The sun never quite gets under the hood.
  if (part == 4 || part == 8) sun *= 0.12;
`,
} satisfies SurfaceOptions;

/** How far the walk's own clip carries the figure in one round, and the run's. Metres. */
type Gait = { readonly seconds: number; readonly speed: number; readonly steps: readonly number[] };

/** In the Wanderer's own space: they look along +z, and their right is −x. */
const WRIST = new Vector3(-0.29, 0.985, 0.2);
const STICK = new Vector3(-0.42, 0.55, 0.72).normalize();
const ELBOW = new Vector3(-0.55, -1, -0.45).normalize();
/** From the lantern's ring to the middle of its paper. */
const HANGS = 0.212;
/** How bright it is before the first memory is found. */
const DIM = 0.75;
/** How much brighter each fragment makes it. */
const BRIGHTER = 0.14;

/**
 * The balls the cloak can't go into: a bone, a place on the way to the next one, and a radius.
 * The tunic hangs behind the legs, and across both of them: there the balls lie a little further
 * back, and some are halfway to another bone.
 */
const BODY: readonly (readonly [
  bone: string,
  up: number,
  radius: number,
  back?: number,
  other?: string,
])[] = [
  ['chest', 0.04, 0.128],
  ['spine', 0.12, 0.13],
  ['hips', 0.06, 0.142],
  ['legL', 0.1, 0.105, 0.02],
  ['legR', 0.1, 0.105, 0.02],
  ['legL', 0.24, 0.105, 0.03],
  ['legR', 0.24, 0.105, 0.03],
  ['legL', 0.16, 0.14, 0.02, 'legR'],
  ['shinL', 0.05, 0.12, 0.045],
  ['shinR', 0.05, 0.12, 0.045],
  ['shinL', 0.05, 0.14, 0.03, 'shinR'],
  ['shinL', 0.2, 0.082],
  ['shinR', 0.2, 0.082],
  ['footL', 0.0, 0.085],
  ['footR', 0.0, 0.085],
  ['armL', 0.03, 0.085],
  ['armR', 0.03, 0.085],
  ['armL', 0.13, 0.068],
  ['armR', 0.13, 0.068],
  ['forearmL', 0.0, 0.062],
  ['forearmR', 0.0, 0.062],
  ['forearmL', 0.11, 0.058],
  ['wristL', 0.03, 0.062],
];

export interface WandererStep {
  readonly walker: Walker;
  readonly ground: number;
  /** How deep they stand in water: 0 on dry land. */
  readonly wading: number;
  readonly delta: number;
  /** Seconds since the world began, for the wind. */
  readonly time: number;
  /** How many fragments the player has found: the lantern is brighter with each. */
  readonly found: number;
}

export interface Wanderer {
  readonly group: Group;
  /** Puts them somewhere at once. */
  place(step: WandererStep): void;
  /** Returns true when a foot came down. */
  update(step: WandererStep): boolean;
  dispose(): void;
}

export function createWanderer(air: Air, traveller: Traveller): Wanderer {
  const group = new Group();
  group.name = 'wanderer';
  const figure = new Group();
  const { figure: skinned, root, lantern, stick, clips, gaits } = traveller;
  figure.add(root, skinned);
  group.add(figure);
  const material = createSurface(air, options);
  const shadow = createShadow(air, options);
  for (const mesh of [skinned, lantern, stick]) {
    mesh.material = material;
    mesh.customDepthMaterial = shadow;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  }
  group.add(lantern);

  const bone = (name: string): Bone => {
    const found = root.getObjectByName(name) ?? (root.name === name ? root : undefined);
    if (!found) throw new Error(`The Wanderer has no ${name}`);
    return found as Bone;
  };
  const bones = {
    chest: bone('chest'),
    arm: bone('armR'),
    forearm: bone('forearmR'),
    wrist: bone('wristR'),
    hand: bone('handR'),
    hold: bone('hold'),
    armL: bone('armL'),
    forearmL: bone('forearmL'),
  };
  bones.hold.add(stick);
  figure.updateMatrixWorld(true);
  const chestRest = bones.chest.matrixWorld.clone().invert();
  const rest = new Map<Object3D, Quaternion>(
    Object.values(bones).map((one) => [one, one.quaternion.clone()]),
  );
  /** The left arm at ease, for a walk without swagger. */
  const easy = new Map<Object3D, Quaternion>();
  const lengths = { arm: bones.forearm.position.length(), forearm: bones.wrist.position.length() };

  const mixer = new AnimationMixer(figure);
  const actions = Object.fromEntries(
    clips.map((clip) => {
      const action = mixer.clipAction(clip);
      // The time is set by hand, so the walk and the run keep step with each other.
      action.timeScale = 0;
      action.play();
      return [clip.name, action];
    }),
  ) as Record<'idle' | 'walk' | 'hurry', AnimationAction>;
  const walkGait = gaits['walk'] as Gait;
  const hurryGait = gaits['hurry'] as Gait;

  const cloak = createCloak(air, chestRest);
  group.add(cloak.mesh);
  const balls = new Float32Array(BODY.length * 4);
  const body = BODY.map(([name, up, radius, back = 0, other]) => ({
    bone: bone(name),
    other: other && bone(other),
    up,
    radius,
    back,
  }));
  const wind = new Vector3();

  const halo = createHalo(air);
  group.add(halo);

  /** Round and round: 0 to 1 is one step with each foot. */
  let phase = 0;
  let breath = 0;
  let moving = 0;
  let pace = 0;
  const swing = { now: new Vector3(), before: new Vector3(), tip: new Vector3(), left: 0 };

  const [v1, v2, v3, v4] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const [q1, q2, q3] = [new Quaternion(), new Quaternion(), new Quaternion()];
  const matrix = new Matrix4();
  const UP = new Vector3(0, 1, 0);

  /** Turns a bone to point at a place, with as little twist as it can. */
  const aim = (one: Bone, at: Vector3) => {
    const parent = (one.parent as Object3D).getWorldQuaternion(q1);
    q2.copy(parent).multiply(rest.get(one) as Quaternion);
    const from = v3.set(0, 1, 0).applyQuaternion(q2);
    const to = v4.copy(at).sub(one.getWorldPosition(new Vector3())).normalize();
    q3.setFromUnitVectors(from, to).multiply(q2);
    one.quaternion.copy(parent.invert()).multiply(q3);
    one.updateMatrixWorld(true);
  };

  /** The arm with the lantern: shoulder, elbow, hand, in that order. */
  const holdOut = () => {
    const turn = figure.getWorldQuaternion(new Quaternion());
    const shoulder = bones.arm.getWorldPosition(new Vector3());
    // The hand goes along with the chest, but only half as far.
    const base = v1.copy(WRIST).applyQuaternion(turn).add(figure.getWorldPosition(v2));
    const carried = v2.copy(WRIST).applyMatrix4(chestRest).applyMatrix4(bones.chest.matrixWorld);
    const wrist = base.lerp(carried, 0.5).clone();
    const way = wrist.clone().sub(shoulder);
    const far = Math.min(way.length(), (lengths.arm + lengths.forearm) * 0.985);
    way.normalize();
    const cos = (lengths.arm ** 2 + far ** 2 - lengths.forearm ** 2) / (2 * lengths.arm * far);
    const along = lengths.arm * Math.min(1, Math.max(-1, cos));
    const aside = Math.sqrt(Math.max(0, lengths.arm ** 2 - along ** 2));
    const pole = ELBOW.clone().applyQuaternion(turn);
    pole.addScaledVector(way, -pole.dot(way)).normalize();
    const elbow = shoulder.clone().addScaledVector(way, along).addScaledVector(pole, aside);
    aim(bones.arm, elbow);
    aim(bones.forearm, wrist);
    bones.wrist.quaternion.copy(rest.get(bones.wrist) as Quaternion);
    // The hand is turned so that the stick, which runs along its −x, points where it should.
    const stickWay = STICK.clone().applyQuaternion(turn);
    const across = stickWay.clone().negate();
    const fingers = wrist.sub(elbow).normalize();
    fingers.addScaledVector(across, -fingers.dot(across)).normalize();
    matrix.makeBasis(across, fingers, new Vector3().crossVectors(across, fingers));
    q1.setFromRotationMatrix(matrix);
    bones.wrist.updateMatrixWorld(true);
    bones.hand.quaternion.copy(bones.wrist.getWorldQuaternion(q2).invert()).multiply(q1);
    bones.hand.updateMatrixWorld(true);
  };

  const pose = ({ walker, ground }: WandererStep) => {
    figure.position.set(walker.x, ground, walker.z);
    figure.rotation.y = walker.facing + Math.PI;
    actions.idle.time = breath * actions.idle.getClip().duration;
    actions.walk.time = phase * walkGait.seconds;
    // The two clips don't start on the same foot at the same time.
    actions.hurry.time = ((phase + HURRY_AHEAD) % 1) * hurryGait.seconds;
    actions.idle.setEffectiveWeight(1 - moving);
    actions.walk.setEffectiveWeight(moving * (1 - pace));
    actions.hurry.setEffectiveWeight(moving * pace);
    mixer.update(0);
    for (const [one, turn] of easy) one.quaternion.slerp(turn, 0.72);
    figure.updateMatrixWorld(true);
    holdOut();
  };

  const surroundings = ({ walker, ground, wading, time }: WandererStep) => {
    const [sin, cos] = [Math.sin(walker.facing), Math.cos(walker.facing)];
    body.forEach(({ bone: one, other, up, radius, back }, i) => {
      v1.set(0, up, 0).applyMatrix4(one.matrixWorld);
      if (other) v1.lerp(v2.set(0, up, 0).applyMatrix4(other.matrixWorld), 0.5);
      v1.x += sin * back;
      v1.z += cos * back;
      v1.toArray(balls, i * 4);
      balls[i * 4 + 3] = radius;
    });
    // The gust that passes through the grass here, and never quite still.
    const gust = 0.2 + 0.7 * air.gust(walker.x, walker.z) + 0.15 * Math.sin(time * 1.31 + 1);
    const { x, y, z } = air.uniforms.uWind!.value as Vector3;
    wind.set(x, y, z).multiplyScalar(0.25 + 0.75 * gust);
    wind.x += 0.2 * Math.sin(time * 2.3);
    // In the water, the hem floats.
    return {
      chest: bones.chest.matrixWorld,
      balls,
      floor: ground + Math.max(0.015, 0.7 * wading - 0.03),
      wind,
    };
  };

  /** The lantern hangs from the tip of the stick and swings, a little heavier than paper is. */
  const hang = (delta: number, atOnce: boolean) => {
    const tip = v1.set(0, 0.505, -0.076).applyMatrix4(bones.hold.matrixWorld);
    if (atOnce) {
      swing.now.copy(tip).y -= HANGS;
      swing.before.copy(swing.now);
      swing.tip.copy(tip);
      swing.left = 0;
    }
    swing.left += delta;
    const steps = Math.min(6, Math.floor(swing.left * 90));
    swing.left = Math.min(1 / 90, swing.left - steps / 90);
    for (let i = 1; i <= steps; i += 1) {
      const from = v2.lerpVectors(swing.tip, tip, i / steps);
      v3.copy(swing.now).sub(swing.before).multiplyScalar(0.985);
      swing.before.copy(swing.now);
      swing.now.add(v3);
      swing.now.y -= 9.8 / 8100;
      swing.now.sub(from).setLength(HANGS).add(from);
    }
    if (steps > 0) swing.tip.copy(tip);
    const up = v3.copy(tip).sub(swing.now).normalize();
    lantern.position.copy(tip);
    lantern.quaternion.setFromUnitVectors(UP, up);
    q1.setFromAxisAngle(UP, figure.rotation.y);
    lantern.quaternion.multiply(q1);
    halo.position.copy(swing.now);
  };

  let bright = DIM;
  /** The light in it: alive, and never flickering. */
  const shine = ({ time, delta, found }: WandererStep, atOnce: boolean) => {
    const wanted = DIM + BRIGHTER * found;
    bright = atOnce ? wanted : bright + (wanted - bright) * closes(0.5, delta);
    const now = bright * (1 + 0.035 * Math.sin(time * 5.1) + 0.03 * Math.sin(time * 7.7 + 2));
    air.uniforms.uLantern.value.set(swing.now.x, swing.now.y, swing.now.z, now);
  };

  const everything = (step: WandererStep, atOnce: boolean) => {
    pose(step);
    const around = surroundings(step);
    if (atOnce) cloak.settle(around);
    else cloak.update(around, step.delta);
    hang(step.delta, atOnce);
    shine(step, atOnce);
    air.uniforms.uWalker.value.set(step.walker.x, step.ground, step.walker.z);
  };

  for (const one of [bones.armL, bones.forearmL])
    easy.set(one, relaxed(one, rest.get(one) as Quaternion));

  return {
    group,
    place(step) {
      [phase, moving, pace] = [0, 0, 0];
      everything(step, true);
    },
    update(step) {
      const { walker, delta } = step;
      const speed = Math.hypot(walker.vx, walker.vz);
      moving += ((speed > 0.12 ? 1 : 0) - moving) * closes(0.07, delta);
      const wanted = Math.min(1, Math.max(0, (speed - WALK) / (hurryGait.speed - WALK)));
      pace += (wanted - pace) * closes(0.09, delta);
      // One round covers this much ground, so the feet never slide.
      const stride =
        walkGait.speed * walkGait.seconds * (1 - pace) + hurryGait.speed * hurryGait.seconds * pace;
      const was = phase;
      const round = phase + (speed * delta) / stride;
      phase = round % 1;
      breath = (breath + delta * 0.36) % 1;
      everything(step, false);
      if (speed < 0.3) return false;
      return LANDS.some(
        (land) => (was < land && round >= land) || (was < land + 1 && round >= land + 1),
      );
    },
    dispose() {
      mixer.stopAllAction();
      cloak.dispose();
      for (const mesh of [skinned, lantern, stick]) mesh.geometry.dispose();
      (skinned as SkinnedMesh).skeleton.dispose();
      material.dispose();
      shadow.dispose();
      halo.geometry.dispose();
      halo.material.dispose();
    },
  };
}

/** Where in the round each foot comes down. */
const LANDS = [0.47, 0.97];
/** The run's clip starts this much later in its round than the walk's. */
const HURRY_AHEAD = 0.82;

/** Hanging down beside the body, a little bent. */
function relaxed(one: Bone, rest: Quaternion): Quaternion {
  const parent = (one.parent as Object3D).getWorldQuaternion(new Quaternion());
  const world = parent.clone().multiply(rest);
  const from = new Vector3(0, 1, 0).applyQuaternion(world);
  const to = one.name === 'armL' ? new Vector3(0.1, -1, -0.02) : new Vector3(-0.02, -1, 0.24);
  const turned = new Quaternion().setFromUnitVectors(from, to.normalize()).multiply(world);
  const local = parent.invert().multiply(turned);
  one.quaternion.copy(local);
  one.updateMatrixWorld(true);
  return local.clone();
}

/** The glow around the lantern: a soft patch of light that faces the camera. */
function createHalo(air: Air): Mesh<PlaneGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    name: 'halo',
    uniforms: air.uniforms,
    vertexShader: /* glsl */ `
varying vec2 vAt;
varying vec3 vWorld;
void main() {
  vAt = position.xy;
  vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  // A little nearer to the camera, so the paper doesn't cut through it.
  view.xyz *= 1.0 - 0.14 / max(-view.z, 1.0);
  view.xy += position.xy * 0.62;
  vWorld = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  gl_Position = projectionMatrix * view;
}
`,
    fragmentShader: /* glsl */ `
${FRAGMENT_AIR}
varying vec2 vAt;
varying vec3 vWorld;
void main() {
  float out_ = length(vAt);
  float light = sq(max(0.0, 1.0 - out_)) * (0.35 + 0.65 * sq(max(0.0, 1.0 - out_)));
  vec3 colour = uLanternLight * light * 0.3 * uLantern.w;
  gl_FragColor = vec4(colour * exp(-uMistShape.x * distance(vWorld, cameraPosition)), 1.0);
}
`,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.name = 'halo';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}
