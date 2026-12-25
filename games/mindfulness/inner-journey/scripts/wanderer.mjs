/**
 * The Wanderer, for scripts/assets.mjs. From the CC0 character come its skeleton, its movements,
 * its arms and its legs. The rest is made here: a taller, slimmer figure in a tunic, a mantle and
 * a hood with nothing but shadow in it, and the paper lantern. The cloak isn't here: it's cloth,
 * and moves by itself (src/world/cloak.ts).
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { primitives, read } from './glb.mjs';
import { smoothNormals } from './shapes.mjs';

/** What each part is made of: the numbers the game's material knows (src/world/wanderer.ts). */
export const PARTS = {
  cloth: 0,
  tunic: 1,
  leather: 2,
  wrap: 3,
  hollow: 4,
  trim: 5,
  wood: 6,
  paper: 7,
  face: 8,
  scarf: 9,
};

/** The game's names for the bones, and the original's. A bone comes after its parent. */
const BONES = [
  ['hips', 'hips'],
  ['spine', 'spine', 'hips'],
  ['chest', 'chest', 'spine'],
  ['head', 'head', 'chest'],
  ...['L', 'R'].flatMap((side) => {
    const from = side === 'L' ? 'l' : 'r';
    return [
      [`arm${side}`, `upperarm.${from}`, 'chest'],
      [`forearm${side}`, `lowerarm.${from}`, `arm${side}`],
      [`wrist${side}`, `wrist.${from}`, `forearm${side}`],
      [`hand${side}`, `hand.${from}`, `wrist${side}`],
      [`leg${side}`, `upperleg.${from}`, 'hips'],
      [`shin${side}`, `lowerleg.${from}`, `leg${side}`],
      [`foot${side}`, `foot.${from}`, `shin${side}`],
      [`toes${side}`, `toes.${from}`, `foot${side}`],
    ];
  }),
  ['hold', 'handslot.r', 'handR'],
];
const CLIPS = {
  idle: { from: 'Idle' },
  // The original marches, with its knees up. The arms and the body are from it, the legs aren't.
  walk: { from: 'Walking_A', lands: { L: 0.95, R: 0.45 } },
  hurry: { from: 'Running_A' },
};
/**
 * How a person's leg goes round in a walk, in degrees, for every tenth of the round from the
 * moment the heel comes down: how far ahead the thigh is, how far the knee is bent, and how far
 * the foot and the toes are turned up. The usual curves, with a slightly longer stride.
 */
const LEG = {
  leg: [34, 25, 15, 4, -8, -20, -9, 13, 31, 38],
  shin: [4, 14, 14, 8, 4, 12, 40, 66, 56, 18],
  foot: [-6, -11, -1, 4, 9, 8, -15, 2, 7, 4],
  toes: [4, 0, 0, 0, 3, 25, 28, 6, 0, 3],
};
/** Which way each turns, seen from the side: the knee bends the other way. */
const BENDS = { leg: -1, shin: 1, foot: -1, toes: -1 };

/** A smooth line through values that go round, at a part of the round. */
function round(values, part) {
  const n = values.length;
  const at = (((part % 1) + 1) % 1) * n;
  const i = Math.floor(at);
  const t = at - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => values[(i + k + n) % n]);
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

/** Frames a second. The originals are sampled again at an even pace. */
const RATE = 30;

const mix = (a, b, t) => a + (b - a) * t;
const step = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** A value moved from one ruler to another, straight between the marks. */
const along = (value, from, to) => {
  let i = 0;
  while (i < from.length - 2 && value > from[i + 1]) i += 1;
  return mix(to[i], to[i + 1], (value - from[i]) / (from[i + 1] - from[i]));
};

/** Where a place on the original's arm or leg goes: longer legs, thinner limbs, narrower hips. */
const SHAPE = {
  arm([x, y, z]) {
    const side = Math.sign(x) || 1;
    const out = along(
      Math.abs(x),
      [0.09, 0.212, 0.454, 0.713, 0.787, 0.97],
      [0.07, 0.15, 0.37, 0.58, 0.63, 0.73],
    );
    const thin = mix(0.4, 0.52, step(0.25, 0.5, Math.abs(x))) - 0.1 * step(0.6, 0.76, Math.abs(x));
    return [side * out, 1.13 + (y - 1.107) * thin, z * thin];
  },
  leg([x, y, z]) {
    const side = Math.sign(x) || 1;
    const up = along(y, [0, 0.026, 0.145, 0.292, 0.519, 0.6], [0, 0.017, 0.095, 0.4, 0.72, 0.79]);
    return [side * 0.092 + (x - side * 0.171) * 0.62, up, z * 0.66];
  },
};
const TORSO = { hips: [0, 0.665, 0], spine: [0, 0.8, 0], chest: [0, 1.02, 0], head: [0, 1.205, 0] };

/**
 * A surface through rings of points, from the first to the last, or through arches, which don't
 * come round to where they began. Each triangle knows its band.
 */
function loft(rings, closed = true) {
  const around = rings[0].length;
  const index = [];
  const band = [];
  for (let r = 0; r < rings.length - 1; r += 1) {
    for (let i = 0; i < (closed ? around : around - 1); i += 1) {
      const next = (i + 1) % around;
      const [a, b] = [r * around + i, r * around + next];
      const [c, d] = [a + around, b + around];
      index.push(a, c, b, b, c, d);
      band.push(r, r);
    }
  }
  return { position: rings.flat(2), index, band };
}

const circle = (count, make) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return make(Math.sin(angle), Math.cos(angle), angle);
  });

/**
 * Gives a shape its parts, how open each corner is to the sky, and its bones. A triangle is all of
 * one part: where two parts meet, they each get corners of their own, so no colour runs into
 * another, but the light still goes smoothly over both.
 */
function dress(shape, { part, open = () => 1, bones }) {
  const { position } = shape;
  const normal = shape.normal ?? smoothNormals(shape);
  const at = (corner) => [0, 1, 2].map((n) => position[corner * 3 + n]);
  const out = { position: [], normal: [], colour: [], joints: [], weights: [], index: [] };
  const made = new Map();
  for (let i = 0; i < shape.index.length; i += 3) {
    const corners = [0, 1, 2].map((n) => shape.index[i + n]);
    const middle = [0, 1, 2].map(
      (n) => corners.reduce((sum, corner) => sum + position[corner * 3 + n], 0) / 3,
    );
    const own = typeof part === 'function' ? part(middle, shape.band?.[i / 3]) : part;
    for (const corner of corners) {
      const key = `${corner} ${own}`;
      if (!made.has(key)) {
        made.set(key, out.position.length / 3);
        const place = at(corner);
        out.position.push(...place);
        out.normal.push(...[0, 1, 2].map((n) => normal[corner * 3 + n]));
        out.colour.push(own / 255, open(place), 0, 1);
        const pulls = bones(place, corner).filter(([, weight]) => weight > 0.004);
        pulls.sort((a, b) => b[1] - a[1]);
        const kept = pulls.slice(0, 4);
        const sum = kept.reduce((total, [, weight]) => total + weight, 0);
        for (let n = 0; n < 4; n += 1) {
          out.joints.push(kept[n] ? BONES.findIndex(([name]) => name === kept[n][0]) : 0);
          out.weights.push(kept[n] ? kept[n][1] / sum : 0);
        }
      }
      out.index.push(made.get(key));
    }
  }
  return out;
}

const merge = (shapes) => {
  const all = { position: [], normal: [], colour: [], joints: [], weights: [], index: [] };
  for (const shape of shapes) {
    const first = all.position.length / 3;
    for (const key of ['position', 'normal', 'colour', 'joints', 'weights']) {
      if (shape[key]) for (const value of shape[key]) all[key].push(value);
    }
    for (const corner of shape.index) all.index.push(corner + first);
  }
  return all;
};

/** The spine's pull at a height, from the hips to the chest. */
const torso = (y) => {
  const chest = step(0.86, 1.04, y);
  const hips = step(0.84, 0.7, y);
  return { chest, hips, spine: Math.max(0, 1 - chest - hips) };
};

function tunic() {
  const rings = [
    [1.2, 0.058, 0.056],
    [1.165, 0.105, 0.07],
    [1.12, 0.148, 0.09],
    [1.04, 0.15, 0.104],
    [0.95, 0.138, 0.1],
    [0.875, 0.127, 0.094],
    [0.868, 0.136, 0.103],
    [0.83, 0.137, 0.104],
    [0.823, 0.129, 0.097],
    [0.74, 0.149, 0.118],
    [0.64, 0.168, 0.138],
    [0.54, 0.186, 0.156],
    [0.497, 0.192, 0.162],
    [0.47, 0.196, 0.166],
  ].map(([y, rx, rz]) =>
    circle(20, (sin, cos, angle) => {
      // The skirt falls in folds, and is cut a little shorter in front.
      const loose = step(0.8, 0.5, y);
      const fold = 1 + 0.07 * loose * Math.cos(angle * 5);
      return [sin * rx * fold, y + 0.03 * loose * cos, cos * rz * fold];
    }),
  );
  return dress(loft(rings), {
    // The belt, and a hem of another cloth.
    part: (_, band) =>
      band >= 5 && band <= 7 ? PARTS.leather : band === 12 ? PARTS.wrap : PARTS.tunic,
    open: ([, y]) => 0.55 + 0.45 * step(0.4, 0.75, y),
    bones([x, y]) {
      const leg = 0.62 * step(0.74, 0.5, y);
      const left = step(-0.07, 0.07, x);
      const { chest, hips, spine } = torso(y);
      return Object.entries({
        chest,
        spine,
        hips: hips * (1 - leg),
        legL: hips * leg * left,
        legR: hips * leg * (1 - left),
      });
    },
  });
}

function mantle() {
  const rings = [
    [1.262, 0.078, 0.082],
    [1.228, 0.128, 0.106],
    [1.185, 0.196, 0.134],
    [1.13, 0.24, 0.16],
    [1.06, 0.268, 0.188],
    [0.984, 0.291, 0.21],
    [0.96, 0.297, 0.215],
    [0.954, 0.28, 0.2],
  ].map(([y, rx, rz], r) =>
    circle(24, (sin, cos, angle) => {
      const low = step(1.13, 0.99, y);
      const fold = 1 + 0.045 * low * Math.cos(angle * 6 + 0.6);
      // Longer behind than in front, with a hem that isn't quite even.
      const hem = low * (0.036 * cos + 0.012 * Math.cos(angle * 6 + 0.6) + (r > 6 ? 0.004 : 0));
      return [sin * rx * fold, y + hem, cos * rz * fold - 0.006];
    }),
  );
  return dress(loft(rings), {
    part: (_, band) => (band >= 5 ? PARTS.trim : PARTS.cloth),
    open: ([, y]) => 0.65 + 0.35 * step(0.96, 1.08, y),
    bones([x, y]) {
      const arm = 0.45 * step(0.12, 0.26, Math.abs(x)) * step(1.2, 1.1, y);
      return [
        ['chest', 1 - arm],
        [x > 0 ? 'armL' : 'armR', arm],
      ];
    },
  });
}

/**
 * The hood, from the edge around the face backwards. It's made like the hood of a pram: arches from
 * one side of the neck over the head to the other, each a little further back, until the last lies
 * against the nape. Its inside is as dark as it gets.
 */
function hood() {
  const SPAN = 18;
  const NECK = 1.214;
  /** Where the arch stands on the neck, how wide it is halfway up, and how high and how far forward its top is. */
  const arch = ([neckX, neckZ, wide, topY, topZ]) => {
    const over = 0.95 * wide;
    const side = (wide - 0.125 * neckX - 0.375 * over) / 0.375;
    const marks = [
      [neckX, NECK, neckZ],
      [side, mix(NECK, topY, 0.24), mix(neckZ, topZ, 0.12)],
      // Just below the top, so a soft ridge runs over the head, where the two halves are sewn.
      [over, topY - 0.01, mix(neckZ, topZ, 0.82)],
      [0, topY, topZ],
    ];
    return Array.from({ length: SPAN + 1 }, (_, i) => {
      const u = (i / SPAN) * 2 - 1;
      const t = 1 - Math.abs(u);
      const pull = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3];
      const [x, y, z] = [0, 1, 2].map((n) =>
        marks.reduce((sum, mark, m) => sum + mark[n] * pull[m], 0),
      );
      return [Math.sign(u) * x, y, z];
    });
  };
  const EDGE = [0.046, 0.104, 0.097, 1.508, 0.138];
  const outside = [
    EDGE,
    [0.056, 0.112, 0.112, 1.526, 0.154],
    [0.078, 0.098, 0.13, 1.556, 0.118],
    [0.1, 0.066, 0.144, 1.582, 0.062],
    [0.112, 0.02, 0.15, 1.591, 0.0],
    [0.112, -0.028, 0.146, 1.573, -0.06],
    [0.1, -0.064, 0.134, 1.53, -0.11],
    [0.08, -0.085, 0.115, 1.47, -0.142],
    [0.058, -0.096, 0.09, 1.402, -0.153],
    [0.036, -0.102, 0.061, 1.33, -0.144],
    [0.015, -0.104, 0.03, 1.264, -0.125],
    [0.002, -0.104, 0.004, 1.222, -0.108],
  ].map(arch);
  const inside = [
    EDGE,
    [0.062, 0.076, 0.106, 1.522, 0.1],
    [0.08, 0.03, 0.118, 1.54, 0.03],
    [0.07, -0.03, 0.102, 1.51, -0.055],
    [0.04, -0.06, 0.062, 1.42, -0.1],
    [0.002, -0.07, 0.004, 1.25, -0.09],
  ].map(arch);
  const bones = ([, y]) => [
    ['head', 0.25 + 0.75 * step(1.2, 1.3, y)],
    ['chest', 0.75 * step(1.3, 1.2, y)],
  ];
  const hollow = loft(inside, false);
  // A head, only just there: a brow and a nose that the lantern may find.
  const head = loft(
    [
      [1.49, 0.002, 0.002],
      [1.482, 0.03, 0.032],
      [1.455, 0.062, 0.066],
      [1.415, 0.078, 0.08],
      [1.375, 0.077, 0.079],
      [1.335, 0.068, 0.073],
      [1.295, 0.05, 0.06],
      [1.26, 0.04, 0.045],
    ].map(([y, rx, rz]) =>
      circle(14, (sin, cos) => {
        const nose = cos > 0.95 ? 0.014 * step(1.33, 1.36, y) * step(1.42, 1.385, y) : 0;
        return [sin * rx, y, 0.012 + cos * rz + nose];
      }),
    ),
  );
  // A scarf around the neck and up over the chin, in loose folds.
  const scarf = loft(
    [
      [1.205, 0.07, 0.068, -0.004],
      [1.216, 0.098, 0.098, 0.004],
      [1.238, 0.108, 0.112, 0.01],
      [1.258, 0.097, 0.101, 0.012],
      [1.266, 0.095, 0.101, 0.013],
      [1.288, 0.099, 0.108, 0.014],
      [1.308, 0.089, 0.1, 0.014],
      [1.318, 0.072, 0.084, 0.012],
    ].map(([y, rx, rz, z]) =>
      circle(18, (sin, cos, angle) => [
        sin * rx * (1 + 0.03 * Math.cos(angle * 3 + y * 60)),
        y + 0.014 * cos + 0.006 * Math.cos(angle * 2 + y * 40),
        z + cos * rz,
      ]),
    ),
  );
  const up = ([, y]) => [
    ['head', step(1.2, 1.32, y)],
    ['chest', 1 - step(1.2, 1.32, y)],
  ];
  return [
    dress(loft(outside, false), {
      part: (_, band) => (band < 1 ? PARTS.trim : PARTS.cloth),
      open: ([, y]) => 0.6 + 0.4 * step(1.22, 1.38, y),
      bones,
    }),
    dress(
      { ...hollow, normal: smoothNormals(hollow).map((value) => -value) },
      { part: PARTS.hollow, open: () => 0.12, bones },
    ),
    dress(head, { part: PARTS.face, open: ([, y]) => 0.34 - 0.22 * step(1.3, 1.44, y), bones: up }),
    dress(scarf, {
      part: PARTS.scarf,
      open: ([, y]) => 0.95 - 0.3 * step(1.27, 1.32, y),
      bones: up,
    }),
  ];
}

/** What holds the mantle together under the chin. */
function clasp() {
  const rows = [
    [0.018, 0.021],
    [0.009, 0.024],
    [0.0, 0.017],
    [-0.004, 0.001],
  ].map(([deep, radius]) =>
    circle(10, (sin, cos) => [sin * radius, 1.178 + cos * radius + deep * 0.5, 0.152 - deep]),
  );
  return dress(loft(rows), { part: PARTS.trim, bones: () => [['chest', 1]] });
}

/** The lantern hangs from its ring, at the origin. Its folds are what makes it paper. */
function lantern() {
  const turned = (rows, part, around = 14) => {
    const shape = loft(
      rows.map(([y, radius]) => circle(around, (sin, cos) => [sin * radius, y, cos * radius])),
    );
    return dress(shape, { part, bones: () => [['hips', 1]] });
  };
  const paper = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    const round = 0.044 + 0.046 * Math.sin(Math.PI * (0.1 + 0.8 * t)) ** 0.8;
    paper.push([-0.115 - 0.195 * t, round - (i % 2 ? 0 : 0.006)]);
  }
  return merge([
    turned(
      [
        [0, 0.0016],
        [-0.1, 0.0016],
      ],
      PARTS.wood,
      4,
    ),
    turned(
      [
        [-0.094, 0.002],
        [-0.096, 0.034],
        [-0.1, 0.046],
        [-0.114, 0.048],
        [-0.118, 0.04],
      ],
      PARTS.wood,
    ),
    turned(paper, PARTS.paper),
    turned(
      [
        [-0.307, 0.039],
        [-0.31, 0.047],
        [-0.322, 0.046],
        [-0.328, 0.032],
        [-0.329, 0.002],
      ],
      PARTS.wood,
    ),
    turned(
      [
        [-0.329, 0.004],
        [-0.345, 0.0075],
        [-0.353, 0.005],
        [-0.415, 0.0105],
        [-0.417, 0.001],
      ],
      PARTS.scarf,
      6,
    ),
  ]);
}

/** The stick in the hand: it bends a little under the lantern's weight. */
function stick() {
  const rows = [
    [-0.12, 0.0105, 0],
    [0.02, 0.01, 0],
    [0.16, 0.009, -0.004],
    [0.3, 0.0078, -0.018],
    [0.42, 0.0066, -0.044],
    [0.5, 0.0052, -0.074],
    [0.505, 0.001, -0.076],
  ].map(([y, radius, bend]) => circle(6, (sin, cos) => [sin * radius, y, cos * radius + bend]));
  return dress(loft(rows), { part: PARTS.wood, bones: () => [['hips', 1]] });
}

/** Everything about the Wanderer, into the writer. Returns what to say about it. */
export function wanderer(gltf, writer) {
  const { nodes, skins, animations } = gltf.json;
  const node = (name) => nodes.findIndex((one) => one.name === name);
  const parents = new Map();
  nodes.forEach((one, i) => one.children?.forEach((child) => parents.set(child, i)));
  const local = (one, turn = one.rotation, shift = one.translation) =>
    new Matrix4().compose(
      new Vector3(...(shift ?? [0, 0, 0])),
      new Quaternion(...(turn ?? [0, 0, 0, 1])),
      new Vector3(1, 1, 1),
    );
  const world = (i) =>
    parents.has(i) ? world(parents.get(i)).multiply(local(nodes[i])) : local(nodes[i]);

  // The new skeleton: every bone keeps the way it's turned and moves to where the new shape has it.
  const bones = BONES.map(([name, from, parent]) => {
    const rest = world(node(from));
    const old = new Vector3().setFromMatrixPosition(rest).toArray();
    const limb = /leg|shin|foot|toes/.test(name)
      ? 'leg'
      : /arm|wrist|hand|hold/.test(name)
        ? 'arm'
        : undefined;
    const place = new Vector3(...(limb ? SHAPE[limb](old) : TORSO[name]));
    const turn = new Quaternion().setFromRotationMatrix(rest);
    return { name, from, parent, place, turn };
  });
  const bone = (name) => bones.find((one) => one.name === name);
  for (const one of bones) {
    const up = one.parent ? bone(one.parent) : { place: new Vector3(), turn: new Quaternion() };
    const back = up.turn.clone().invert();
    one.shift = one.place.clone().sub(up.place).applyQuaternion(back);
    one.rest = back.multiply(one.turn);
    one.inverse = new Matrix4().compose(one.place, one.turn, new Vector3(1, 1, 1)).invert();
  }

  // The arms and the legs, moved along.
  const joints = skins[0].joints.map((i) => bones.findIndex(({ from }) => from === nodes[i].name));
  const limb = (mesh, kind, part) => {
    const [shape] = primitives(gltf, nodes[node(mesh)].mesh);
    const position = [];
    for (let i = 0; i < shape.position.length; i += 3) {
      position.push(...SHAPE[kind](shape.position.slice(i, i + 3)));
    }
    return dress(
      { position, normal: shape.normal, index: shape.index },
      {
        part,
        open: () => 0.85,
        bones: (_, corner) =>
          [0, 1, 2, 3].map((n) => [
            bones[joints[shape.joints[corner * 4 + n]]]?.name ?? 'hips',
            shape.weights[corner * 4 + n],
          ]),
      },
    );
  };
  const sleeve = ([x]) => (Math.abs(x) > 0.575 ? PARTS.wrap : PARTS.tunic);
  const boot = ([, y]) => (y < 0.43 ? PARTS.leather : PARTS.wood);
  const legs = [limb('Rogue_LegLeft', 'leg', boot), limb('Rogue_LegRight', 'leg', boot)];
  const figure = merge([
    ...legs,
    limb('Rogue_ArmLeft', 'arm', sleeve),
    limb('Rogue_ArmRight', 'arm', sleeve),
    tunic(),
    mantle(),
    clasp(),
    ...hood(),
  ]);

  // The soles, to keep the feet on the ground in every frame, with the new legs as with the old.
  const soles = [];
  for (const [mesh, side] of [
    ['Rogue_LegLeft', 'L'],
    ['Rogue_LegRight', 'R'],
  ]) {
    const [shape] = primitives(gltf, nodes[node(mesh)].mesh);
    for (let i = 0; i < shape.position.length / 3; i += 1) {
      const at = [...shape.position.slice(i * 3, i * 3 + 3)];
      if (at[1] > 0.02) continue;
      const strongest = [0, 1, 2, 3].reduce((a, b) =>
        shape.weights[i * 4 + b] > shape.weights[i * 4 + a] ? b : a,
      );
      const from = nodes[skins[0].joints[shape.joints[i * 4 + strongest]]].name;
      soles.push({ side, from, old: new Vector3(...at), now: new Vector3(...SHAPE.leg(at)) });
    }
  }

  // The skeleton and the skinned figure.
  const first = writer.json.nodes.length;
  bones.forEach((one) => {
    writer.node({
      name: one.name,
      translation: one.shift.toArray(),
      rotation: one.rest.toArray(),
      ...(bones.some(({ parent }) => parent === one.name)
        ? { children: bones.flatMap(({ parent }, i) => (parent === one.name ? [first + i] : [])) }
        : {}),
    });
  });
  // The corners are in millimetres, so the way back from a bone starts by making them metres.
  const metres = new Matrix4().makeScale(0.001, 0.001, 0.001);
  const inverses = Float32Array.from(
    bones.flatMap(({ inverse }) => inverse.clone().multiply(metres).elements),
  );
  writer.json.skins = [
    {
      joints: bones.map((_, i) => first + i),
      skeleton: first,
      inverseBindMatrices: writer.accessor(inverses, 'MAT4'),
    },
  ];
  const mesh = writer.mesh('wanderer', figure);
  const skinned = writer.node({ name: 'wanderer', mesh, skin: 0 });
  writer.json.scenes[0].nodes.push(first, skinned);
  /** Without bones: what hangs from the figure instead of bending with it. */
  const plain = ({ position, normal, colour, index }) => ({ position, normal, colour, index });
  writer.thing('lantern', plain(lantern()));
  writer.thing('stick', plain(stick()));

  // The movements.
  const told = [];
  const extras = {};
  writer.json.animations = Object.entries(CLIPS).map(([name, { from, lands: walks }]) => {
    const clip = animations.find((one) => one.name === from);
    const tracks = new Map();
    let end = 0;
    for (const { sampler, target } of clip.channels) {
      const times = read(gltf, clip.samplers[sampler].input);
      end = Math.max(end, times.at(-1));
      tracks.set(`${nodes[target.node].name} ${target.path}`, {
        times,
        values: read(gltf, clip.samplers[sampler].output),
      });
    }
    const sample = (bone_, path, time) => {
      const track = tracks.get(`${bone_} ${path}`);
      if (!track) return undefined;
      const { times, values } = track;
      const size = values.length / times.length;
      let i = 0;
      while (i < times.length - 2 && times[i + 1] < time) i += 1;
      const t =
        times.length > 1
          ? Math.min(1, Math.max(0, (time - times[i]) / (times[i + 1] - times[i])))
          : 0;
      const [a, b] = [i, Math.min(times.length - 1, i + 1)].map((n) => [
        ...values.slice(n * size, (n + 1) * size),
      ]);
      if (path === 'rotation') return new Quaternion(...a).slerp(new Quaternion(...b), t);
      return new Vector3(...a).lerp(new Vector3(...b), t);
    };
    /** How a bone is turned: as in the original, or for a leg that walks, as a person's is. */
    const turned = (own, old, time) => {
      const [, part, side] = /^(leg|shin|foot|toes)([LR])$/.exec(own) ?? [];
      if (!walks || !part) return sample(old, 'rotation', time);
      const degrees = BENDS[part] * round(LEG[part], time / end - walks[side]);
      // Around the line from one hip to the other, as the bone above it sees that line.
      const { rest, parent } = bone(own);
      const up = bone(parent).turn;
      const turn = new Quaternion().setFromAxisAngle(
        new Vector3(1, 0, 0).applyQuaternion(up.clone().invert()),
        (degrees * Math.PI) / 180,
      );
      return turn.multiply(rest);
    };
    const count = Math.round(end * RATE) + 1;
    const evenly = (many) => Float32Array.from({ length: many }, (_, i) => (i / (many - 1)) * end);

    /** Every bone's place in one frame, for a skeleton with these lengths. */
    const pose = (time, list, hips, turning = (_, old) => sample(old, 'rotation', time)) => {
      const placed = new Map();
      for (const { name: own, from: old, parent, rest, shift } of list) {
        const turn = turning(own, old) ?? rest;
        const move = own === 'hips' ? hips : shift;
        const matrix = new Matrix4().compose(move, turn, new Vector3(1, 1, 1));
        placed.set(own, parent ? placed.get(parent).clone().multiply(matrix) : matrix);
      }
      return placed;
    };
    const before = bones.map((one) => {
      const rest = nodes[node(one.from)];
      return { ...one, shift: new Vector3(...(rest.translation ?? [0, 0, 0])) };
    });
    const oldInverse = new Map(
      bones.map(({ name: own, from: old }) => [own, world(node(old)).invert()]),
    );
    /** Where every point of a sole is. */
    const foot = (placed, which, inverse, side) =>
      soles
        .filter((sole) => sole.side === side)
        .map((sole) => {
          const own = bones.find((one) => one.from === sole.from).name;
          return sole[which].clone().applyMatrix4(inverse(own)).applyMatrix4(placed.get(own));
        });
    const lowest = (feet) => feet.reduce((low, one, i) => (one.y < feet[low].y ? i : low), 0);

    /** Where the hips are at some moments, so the feet stay on the ground, and where the soles are. */
    const stand = (moments) => {
      const hips = [];
      const steps = { L: [], R: [] };
      for (const time of moments) {
        const was = sample('hips', 'translation', time);
        const old = pose(time, before, was);
        const rest = bone('hips').place;
        const shifted = new Vector3((was.x - 0) * 0.62, rest.y, (was.z - 0) * 0.7);
        const now = pose(time, bones, shifted, (own, old_) => turned(own, old_, time));
        const lows = ['L', 'R'].map((side) => [
          foot(old, 'old', (own) => oldInverse.get(own), side),
          foot(now, 'now', (own) => bone(own).inverse, side),
        ]);
        const [wasLow, isLow] = [0, 1].map((n) =>
          Math.min(...lows.map((pair) => pair[n][lowest(pair[n])].y)),
        );
        shifted.y += Math.max(0, wasLow) * 0.7 - isLow;
        hips.push(...shifted.toArray());
        ['L', 'R'].forEach((side, n) =>
          steps[side].push(lows[n][1].map(({ y, z }) => ({ y: y + shifted.y - rest.y, z }))),
        );
      }
      return { hips, steps };
    };
    /**
     * How far the Wanderer has come at each moment, from the foot that carries: the lower one. It's
     * the same point of the sole in both frames, for from the heel to the toes the next one takes
     * over. On a run there are moments when neither foot is down.
     */
    const travel = (moments, steps) => {
      const way = [0];
      let carrying = 0;
      for (let i = 1; i < moments.length; i += 1) {
        const low = (side) => steps[side][i][lowest(steps[side][i])].y;
        const side = steps[low('L') < low('R') ? 'L' : 'R'];
        const point = lowest(side[i]);
        const back = side[i - 1][point].z - side[i][point].z;
        // Going ahead, it isn't carrying: it's on its way past the other one.
        const carries = side[i][point].y < 0.03 && side[i - 1][point].y < 0.03 && back > 0;
        way.push(way[i - 1] + (carries ? back : 0));
        if (carries) carrying += moments[i] - moments[i - 1];
      }
      return { way, speed: carrying > 0 ? way.at(-1) / carrying : 0 };
    };
    let times = evenly(count);
    const pace = evenly(count);
    if (walks) {
      // The game turns the round by the distance walked. So every frame of a walk is the same
      // distance from the next, and the foot on the ground doesn't slide.
      const fine = evenly(481);
      const { way } = travel(fine, stand(fine).steps);
      times = pace.map((_, i) => {
        const wanted = (i / (count - 1)) * way.at(-1);
        const n = Math.max(
          1,
          way.findIndex((one) => one >= wanted),
        );
        return mix(
          fine[n - 1],
          fine[n],
          (wanted - way[n - 1]) / Math.max(1e-6, way[n] - way[n - 1]),
        );
      });
      times[count - 1] = end;
    }
    const { hips, steps } = stand(times);

    // When each foot comes down, and how fast it goes back while it carries: the speed of the walk.
    const down = (side) => steps[side].map((feet) => feet[lowest(feet)].y < 0.022);
    const lands = ['L', 'R'].flatMap((side) =>
      down(side).flatMap((is, i, all) => (is && i > 0 && !all[i - 1] ? [pace[i]] : [])),
    );
    const { speed } = travel(pace, steps);
    extras[name] = {
      seconds: end,
      speed: Math.round(speed * 100) / 100,
      steps: lands.map((t) => Math.round(t * 1000) / 1000).sort((a, b) => a - b),
    };
    told.push(
      `${name}: ${end.toFixed(2)} s, ${speed.toFixed(2)} m/s, feet land at ${lands.map((t) => t.toFixed(2)).join(', ')}`,
    );

    const input = writer.accessor(pace, 'SCALAR', { bounds: true });
    const samplers = [
      { input, output: writer.accessor(Float32Array.from(hips), 'VEC3'), interpolation: 'LINEAR' },
    ];
    const channels = [{ sampler: 0, target: { node: first, path: 'translation' } }];
    bones.forEach((one, i) => {
      const turns = [];
      let last;
      for (const time of times) {
        const turn = (turned(one.name, one.from, time) ?? one.rest).clone();
        // The short way round, from one frame to the next.
        if (last && last.dot(turn) < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
        last = turn.clone();
        turns.push(...turn.toArray());
      }
      const still = turns.every((value, n) => Math.abs(value - turns[n % 4]) < 0.0004);
      const same = still && Math.abs(new Quaternion(...turns.slice(0, 4)).dot(one.rest)) > 0.99999;
      if (same) return;
      const kept = still ? turns.slice(0, 4) : turns;
      const output = writer.accessor(
        Int16Array.from(kept, (value) => Math.round(value * 32767)),
        'VEC4',
        { normalized: true },
      );
      const own = still
        ? writer.accessor(Float32Array.from([0]), 'SCALAR', { bounds: true })
        : input;
      samplers.push({ input: own, output, interpolation: 'LINEAR' });
      channels.push({
        sampler: samplers.length - 1,
        target: { node: first + i, path: 'rotation' },
      });
    });
    return { name, samplers, channels };
  });
  writer.json.scenes[0].extras = extras;
  told.push(
    `figure ${figure.index.length / 3} triangles, ${figure.position.length / 3} corners, ${bones.length} bones`,
  );
  return told;
}
