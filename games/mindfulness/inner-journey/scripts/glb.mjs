/**
 * Just enough glTF for scripts/assets.mjs: reads the triangles out of the originals, and writes
 * the game's own files, with small whole numbers instead of floats. No decoder is needed to load
 * them (KHR_mesh_quantization), so the site's CSP stays as strict as it is.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ARRAYS = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};
const PARTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/** A .gltf with its .bin beside it, or a .glb. */
export function readGltf(path) {
  const file = readFileSync(path);
  if (path.endsWith('.gltf')) {
    const json = JSON.parse(file.toString('utf8'));
    return { json, bin: readFileSync(join(dirname(path), json.buffers[0].uri)) };
  }
  const length = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + length).toString('utf8'));
  return { json, bin: file.subarray(28 + length) };
}

/** An accessor's numbers. Whole numbers that stand for fractions come out as fractions. */
export function read({ json, bin }, index) {
  const accessor = json.accessors[index];
  const view = json.bufferViews[accessor.bufferView];
  const Type = ARRAYS[accessor.componentType];
  const parts = PARTS[accessor.type];
  const start = bin.byteOffset + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const stride = view.byteStride ?? parts * Type.BYTES_PER_ELEMENT;
  const most = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[accessor.componentType] ?? 1;
  const out = new Float64Array(accessor.count * parts);
  for (let i = 0; i < accessor.count; i += 1) {
    const from = start + i * stride;
    const row = new Type(bin.buffer.slice(from, from + parts * Type.BYTES_PER_ELEMENT));
    for (let p = 0; p < parts; p += 1) {
      out[i * parts + p] = accessor.normalized ? Math.max(-1, row[p] / most) : row[p];
    }
  }
  return out;
}

/** The parts of a mesh, each with its material's name. */
export function primitives(gltf, mesh) {
  return gltf.json.meshes[mesh].primitives.map((part) => {
    const get = (name) =>
      part.attributes[name] === undefined ? undefined : read(gltf, part.attributes[name]);
    return {
      material: gltf.json.materials?.[part.material]?.name ?? '',
      position: get('POSITION'),
      normal: get('NORMAL'),
      uv: get('TEXCOORD_0'),
      joints: get('JOINTS_0'),
      weights: get('WEIGHTS_0'),
      index: read(gltf, part.indices),
    };
  });
}

/** Collects accessors and nodes, and turns them into one .glb. */
export class Writer {
  json = {
    asset: { version: '2.0', generator: 'inner-journey/scripts/assets.mjs' },
    extensionsUsed: ['KHR_mesh_quantization'],
    extensionsRequired: ['KHR_mesh_quantization'],
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  #chunks = [];
  #size = 0;

  /** `stride` pads a row that isn't a multiple of four bytes. */
  accessor(values, type, { normalized = false, target, bounds = false } = {}) {
    const parts = PARTS[type];
    const count = values.length / parts;
    const wide = values.BYTES_PER_ELEMENT * parts;
    const stride = target === 34962 ? Math.ceil(wide / 4) * 4 : wide;
    const bytes = Buffer.alloc(stride * count);
    const source = Buffer.from(values.buffer, values.byteOffset, values.byteLength);
    for (let i = 0; i < count; i += 1) source.copy(bytes, i * stride, i * wide, (i + 1) * wide);
    const padded = Math.ceil(bytes.length / 4) * 4;
    this.#chunks.push(bytes, Buffer.alloc(padded - bytes.length));
    this.json.bufferViews.push({
      buffer: 0,
      byteOffset: this.#size,
      byteLength: bytes.length,
      ...(target ? { target } : {}),
      ...(stride !== wide ? { byteStride: stride } : {}),
    });
    this.#size += padded;
    const range = (pick) =>
      Array.from({ length: parts }, (_, p) => {
        let best = values[p];
        for (let i = p; i < values.length; i += parts) best = pick(best, values[i]);
        return best;
      });
    const componentType = Number(
      Object.entries(ARRAYS).find(([, Type]) => values instanceof Type)[0],
    );
    this.json.accessors.push({
      bufferView: this.json.bufferViews.length - 1,
      componentType,
      count,
      type,
      ...(normalized ? { normalized } : {}),
      ...(bounds ? { min: range(Math.min), max: range(Math.max) } : {}),
    });
    return this.json.accessors.length - 1;
  }

  /** A mesh, in millimetres, on a node that scales it back to metres. */
  mesh(name, { position, normal, uv, colour, joints, weights, index }) {
    const attribute = { target: 34962 };
    const millimetres = Int16Array.from(position, (value) => Math.round(value * 1000));
    for (const [i, value] of position.entries()) {
      if (Math.abs(value * 1000 - millimetres[i]) > 1) throw new RangeError(`${name} is too large`);
    }
    const attributes = {
      POSITION: this.accessor(millimetres, 'VEC3', { ...attribute, bounds: true }),
    };
    const byte = (values, most, Type) => Type.from(values, (value) => Math.round(value * most));
    const fraction = { ...attribute, normalized: true };
    if (normal) attributes.NORMAL = this.accessor(byte(normal, 127, Int8Array), 'VEC3', fraction);
    if (uv) attributes.TEXCOORD_0 = this.accessor(byte(uv, 65535, Uint16Array), 'VEC2', fraction);
    if (colour) attributes.COLOR_0 = this.accessor(byte(colour, 255, Uint8Array), 'VEC4', fraction);
    if (joints) attributes.JOINTS_0 = this.accessor(Uint8Array.from(joints), 'VEC4', attribute);
    if (weights) attributes.WEIGHTS_0 = this.accessor(evenWeights(weights), 'VEC4', fraction);
    const indices = this.accessor(Uint16Array.from(index), 'SCALAR', { target: 34963 });
    if (position.length / 3 > 65535) throw new RangeError(`${name} has too many corners`);
    this.json.meshes.push({ name, primitives: [{ attributes, indices }] });
    return this.json.meshes.length - 1;
  }

  /** A mesh on a node of its own, by the name the game asks for. */
  thing(name, parts) {
    const mesh = this.mesh(name, parts);
    this.json.scenes[0].nodes.push(this.node({ name, mesh, scale: [0.001, 0.001, 0.001] }));
  }

  node(node) {
    this.json.nodes.push(node);
    return this.json.nodes.length - 1;
  }

  bytes() {
    this.json.buffers = [{ byteLength: this.#size }];
    let json = Buffer.from(JSON.stringify(this.json));
    json = Buffer.concat([json, Buffer.alloc(Math.ceil(json.length / 4) * 4 - json.length, ' ')]);
    const bin = Buffer.concat(this.#chunks);
    const head = Buffer.alloc(20);
    head.write('glTF', 0);
    head.writeUInt32LE(2, 4);
    head.writeUInt32LE(28 + json.length + bin.length, 8);
    head.writeUInt32LE(json.length, 12);
    head.write('JSON', 16);
    const middle = Buffer.alloc(8);
    middle.writeUInt32LE(bin.length, 0);
    middle.write('BIN\0', 4);
    return Buffer.concat([head, json, middle, bin]);
  }
}

/** Four weights as bytes that still add up to exactly one. */
function evenWeights(weights) {
  const out = new Uint8Array(weights.length);
  for (let i = 0; i < weights.length; i += 4) {
    const row = [0, 1, 2, 3].map((n) => Math.round(weights[i + n] * 255));
    const strongest = row.indexOf(Math.max(...row));
    row[strongest] += 255 - row.reduce((sum, value) => sum + value, 0);
    out.set(row, i);
  }
  return out;
}
