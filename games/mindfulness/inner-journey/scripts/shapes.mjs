/** Triangles for scripts/assets.mjs: joining corners, leaving detail out, and finding normals. */
import { MeshoptSimplifier } from 'meshoptimizer';

/** Joins corners that are in the same place, and drops what's left with no area. */
export function weld({ position, index }) {
  const places = new Map();
  const joined = [];
  const to = [];
  for (let i = 0; i < position.length; i += 3) {
    const key = [0, 1, 2].map((n) => Math.round(position[i + n] * 2000)).join();
    if (!places.has(key)) {
      places.set(key, joined.length / 3);
      joined.push(position[i], position[i + 1], position[i + 2]);
    }
    to.push(places.get(key));
  }
  const out = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [to[index[i]], to[index[i + 1]], to[index[i + 2]]];
    if (a !== b && b !== c && a !== c) out.push(a, b, c);
  }
  return { position: joined, index: out };
}

/** The same shape with about this many triangles. */
export function simplify({ position, index }, triangles, error = 0.05) {
  const [kept] = MeshoptSimplifier.simplify(
    Uint32Array.from(index),
    Float32Array.from(position),
    3,
    triangles * 3,
    error,
    ['ErrorAbsolute'],
  );
  return compact({ position, index: kept });
}

/**
 * A sheet with a picture on it, with about this many triangles: every piece of it stays, and each
 * corner that's left keeps its place in the picture.
 */
export function simplifySheet({ position, uv, index }, triangles, error) {
  const [kept] = MeshoptSimplifier.simplifyWithAttributes(
    Uint32Array.from(index),
    Float32Array.from(position),
    3,
    Float32Array.from(uv),
    2,
    [1, 1],
    null,
    triangles * 3,
    error,
    ['ErrorAbsolute'],
  );
  return kept;
}

/** Leaves out the corners nothing uses. */
export function compact({ position, index }) {
  const to = new Map();
  const out = [];
  const renamed = Array.from(index, (corner) => {
    if (!to.has(corner)) {
      to.set(corner, out.length / 3);
      out.push(position[corner * 3], position[corner * 3 + 1], position[corner * 3 + 2]);
    }
    return to.get(corner);
  });
  return { position: out, index: renamed };
}

/** Smooth normals: each corner faces the way its triangles do, the larger ones counting more. */
export function smoothNormals({ position, index }) {
  const normal = new Float64Array(position.length);
  for (let i = 0; i < index.length; i += 3) {
    const at = [0, 1, 2].map((n) => index[i + n] * 3);
    const [a, b, c] = at.map((k) => [position[k], position[k + 1], position[k + 2]]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const k of at) for (let n = 0; n < 3; n += 1) normal[k + n] += face[n];
  }
  for (let i = 0; i < normal.length; i += 3) {
    const size = Math.hypot(normal[i], normal[i + 1], normal[i + 2]);
    // Two triangles back to back leave nothing. No normal at all would come out white.
    if (size < 1e-9) normal.set([0, 1, 0], i);
    else for (let n = 0; n < 3; n += 1) normal[i + n] /= size;
  }
  return normal;
}
