/**
 * Shapes made in code, face by face: cut stone, planks, paper, a key. Every face is flat and has
 * corners of its own, so edges stay crisp. What a face is made of goes along as four numbers,
 * which the material reads: a colour and how far it gives way to the wind (crafts.ts), or what a
 * stone needs (plants.ts).
 */
import { BufferAttribute, BufferGeometry, Euler, Matrix4, Quaternion, Vector3 } from 'three';

export type Triple = readonly [x: number, y: number, z: number];
export type Four = readonly [number, number, number, number];

export interface Model {
  /** What the faces from here on are made of. */
  paint(four: Four): Model;
  /** Where the faces from here on are put: moved, turned round (radians), leaned and rolled. */
  at(place: Triple, turn?: number, lean?: number, roll?: number): Model;
  /** A flat face. Its corners go anticlockwise, seen from outside. */
  face(...corners: Triple[]): Model;
  /** A block with worn edges, standing on its place. `rough` moves its corners about. */
  block(size: Triple, worn?: number, rough?: number): Model;
  /** Something round that stands: a radius and a height for every ring, from the foot up. */
  turned(rings: readonly (readonly [radius: number, height: number])[], sides: number): Model;
  /** A stick or a rope through some places. */
  stick(places: readonly Triple[], radius: number, sides?: number): Model;
  /** The geometry, with the four numbers under this name. */
  build(name: 'aOwn' | 'aTint'): BufferGeometry;
}

/** Whole numbers mixed up well: the same shape every time, without any order to see. */
const shaken = (a: number, b: number): number => {
  const mixed = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return mixed - Math.floor(mixed) - 0.5;
};

export function createModel(): Model {
  const position: number[] = [];
  const normal: number[] = [];
  const made: number[] = [];
  const matrix = new Matrix4();
  let four: Four = [0, 0, 0, 0];
  /** How many blocks so far: no two are worn alike. */
  let blocks = 0;
  const [a, b, c, side, up] = Array.from({ length: 5 }, () => new Vector3()) as [
    Vector3,
    Vector3,
    Vector3,
    Vector3,
    Vector3,
  ];

  const triangle = (p: Triple, q: Triple, r: Triple) => {
    a.set(...p).applyMatrix4(matrix);
    b.set(...q).applyMatrix4(matrix);
    c.set(...r).applyMatrix4(matrix);
    side.subVectors(b, a);
    up.subVectors(c, a);
    const out = side.cross(up);
    if (out.lengthSq() < 1e-14) return;
    out.normalize();
    for (const corner of [a, b, c]) {
      position.push(corner.x, corner.y, corner.z);
      normal.push(out.x, out.y, out.z);
      made.push(...four);
    }
  };

  const model: Model = {
    paint(next) {
      four = next;
      return model;
    },
    at([x, y, z], turn = 0, lean = 0, roll = 0) {
      const way = new Quaternion().setFromEuler(new Euler(lean, turn, roll, 'YXZ'));
      matrix.compose(new Vector3(x, y, z), way, new Vector3(1, 1, 1));
      return model;
    },
    face(...corners) {
      const [first, ...rest] = corners as [Triple, ...Triple[]];
      for (let i = 0; i < rest.length - 1; i += 1) triangle(first, rest[i]!, rest[i + 1]!);
      return model;
    },
    block([w, h, d], worn = 0.05, rough = 0.03) {
      blocks += 1;
      const [hw, hd] = [w / 2, d / 2];
      const cut = Math.min(worn, w / 3, h / 3, d / 3);
      /** A corner of the box, by its signs, pulled in along two of the three ways. */
      const corner = (sx: number, sy: number, sz: number, keep: 'x' | 'y' | 'z'): Triple => {
        const n = blocks * 8 + (sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0);
        return [
          sx * (hw - (keep === 'x' ? 0 : cut)) + rough * shaken(n, 1),
          (sy > 0 ? h - (keep === 'y' ? 0 : cut) : keep === 'y' ? 0 : cut) + rough * shaken(n, 2),
          sz * (hd - (keep === 'z' ? 0 : cut)) + rough * shaken(n, 3),
        ];
      };
      for (const s of [-1, 1]) {
        const turn = (...four_: Triple[]) => model.face(...(s > 0 ? four_ : four_.reverse()));
        // The six sides…
        turn(
          corner(s, -1, 1, 'x'),
          corner(s, -1, -1, 'x'),
          corner(s, 1, -1, 'x'),
          corner(s, 1, 1, 'x'),
        );
        turn(
          corner(-1, s, 1, 'y'),
          corner(1, s, 1, 'y'),
          corner(1, s, -1, 'y'),
          corner(-1, s, -1, 'y'),
        );
        turn(
          corner(-1, -1, s, 'z'),
          corner(1, -1, s, 'z'),
          corner(1, 1, s, 'z'),
          corner(-1, 1, s, 'z'),
        );
        for (const t of [-1, 1]) {
          const flat = (...four_: Triple[]) => model.face(...(s * t > 0 ? four_ : four_.reverse()));
          // …the twelve worn edges between them…
          flat(
            corner(s, -1, t, 'x'),
            corner(s, 1, t, 'x'),
            corner(s, 1, t, 'z'),
            corner(s, -1, t, 'z'),
          );
          flat(
            corner(-1, s, t, 'y'),
            corner(-1, s, t, 'z'),
            corner(1, s, t, 'z'),
            corner(1, s, t, 'y'),
          );
          flat(
            corner(s, t, -1, 'x'),
            corner(s, t, -1, 'y'),
            corner(s, t, 1, 'y'),
            corner(s, t, 1, 'x'),
          );
          // …and the eight corners.
          for (const u of [-1, 1]) {
            const three = [corner(s, t, u, 'x'), corner(s, t, u, 'y'), corner(s, t, u, 'z')];
            model.face(...(s * t * u > 0 ? three : three.reverse()));
          }
        }
      }
      return model;
    },
    turned(rings, sides) {
      const place = ([radius, height]: readonly [number, number], i: number): Triple => {
        const angle = (i / sides) * Math.PI * 2;
        return [Math.sin(angle) * radius, height, Math.cos(angle) * radius];
      };
      rings.forEach((ring, r) => {
        const next = rings[r + 1];
        if (!next) return;
        for (let i = 0; i < sides; i += 1) {
          model.face(place(ring, i), place(ring, i + 1), place(next, i + 1), place(next, i));
        }
      });
      return model;
    },
    stick(places, radius, sides = 6) {
      const kept = matrix.clone();
      places.forEach((from, n) => {
        const to = places[n + 1];
        if (!to) return;
        const start = new Vector3(...from);
        const way = new Vector3(...to).sub(start);
        const length = way.length();
        const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize());
        matrix.copy(kept).multiply(new Matrix4().compose(start, turn, new Vector3(1, 1, 1)));
        model.turned(
          [
            [0, 0],
            [radius, 0],
            [radius, length],
            [0, length],
          ],
          sides,
        );
      });
      matrix.copy(kept);
      return model;
    },
    build(name) {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
      geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
      geometry.setAttribute(name, new BufferAttribute(new Float32Array(made), 4));
      geometry.computeBoundingSphere();
      return geometry;
    },
  };
  return model;
}
