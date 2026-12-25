#!/usr/bin/env node
/**
 * Makes the game's asset files from the originals (docs/inner-journey/asset-manifest.md): shapes
 * without their textures, in small numbers, and the leaves' outlines as one picture. Nothing is
 * made from a file whose hash isn't in the manifest.
 *
 * The originals aren't in the repo. Put them in a folder with their own names, then:
 *   node scripts/assets.mjs <folder> [nature] [wanderer] [sound]
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Writer, primitives, readGltf } from './glb.mjs';
import { simplify, simplifySheet, smoothNormals, weld } from './shapes.mjs';
import { recording } from './sound.mjs';
import { wanderer } from './wanderer.mjs';

const game = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = readFileSync(
  resolve(game, '../../../docs/inner-journey/asset-manifest.md'),
  'utf8',
);
const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error('Say where the originals are: node scripts/assets.mjs <folder>');
const out = join(game, 'assets');
mkdirSync(out, { recursive: true });

/** An original, once it's certain that it's the one the manifest describes. */
function original(name) {
  const path = join(folder, name);
  if (!existsSync(path)) throw new Error(`${name} isn't in ${folder}`);
  const hash = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (!manifest.includes(hash)) throw new Error(`${name} isn't the file in the manifest: ${hash}`);
  return path;
}

function save(name, bytes) {
  writeFileSync(join(out, name), bytes);
  console.log(`${(statSync(join(out, name)).size / 1024).toFixed(1).padStart(8)} KB  ${name}`);
}

/** The kit's trees, by the names the map uses (src/content/river.ts), and how far each is thinned. */
const TREES = {
  elder: { from: 'TwistedTree_1', leaves: 'round', trunk: 1500 },
  oak: { from: 'TwistedTree_5', leaves: 'round', trunk: 1300 },
  round: { from: 'CommonTree_1', leaves: 'pointed', trunk: 700 },
  tall: { from: 'CommonTree_3', leaves: 'pointed', trunk: 560 },
  young: { from: 'CommonTree_5', leaves: 'pointed', trunk: 520 },
  pine: { from: 'Pine_5', leaves: 'pine', trunk: 300 },
  bare: { from: 'DeadTree_1', trunk: 1500 },
};
/** Where each outline is in the picture of leaves, which is two by two. */
const CELLS = { pointed: [0, 0], round: [1, 0], pine: [0, 1], fern: [1, 1] };
const BOULDERS = ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'];
const PEBBLES = ['Pebble_Round_1', 'Pebble_Round_3', 'Pebble_Square_2'];
const STEPS = ['RockPath_Round_Small_1', 'RockPath_Round_Small_2', 'RockPath_Round_Small_3'];

const inCell = ([column, row], u, v) => {
  const inside = (value) => Math.min(0.996, Math.max(0.004, value));
  return [(column + inside(u)) / 2, (row + inside(v)) / 2];
};

/** Which card each corner belongs to: the corners of one card share no other card's. */
function cardsOf({ position, index }) {
  const parent = Array.from({ length: position.length / 3 }, (_, i) => i);
  const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (let i = 0; i < index.length; i += 3) {
    parent[root(index[i + 1])] = root(index[i]);
    parent[root(index[i + 2])] = root(index[i]);
  }
  return parent.map((_, i) => root(i));
}

/** Half of a plant's leaves: enough for one that comes to the knees. */
function everyOther({ position, normal, uv, index }) {
  const card = cardsOf({ position, index });
  const kept = new Set([...new Set(card)].filter((_, n) => n % 2 === 0));
  const to = new Map();
  const out = { position: [], normal: [], uv: [], index: [] };
  for (const corner of index) {
    if (!kept.has(card[corner])) continue;
    if (!to.has(corner)) {
      to.set(corner, out.position.length / 3);
      for (let n = 0; n < 3; n += 1) {
        out.position.push(position[corner * 3 + n]);
        out.normal.push(normal[corner * 3 + n]);
      }
      out.uv.push(uv[corner * 2], uv[corner * 2 + 1]);
    }
    out.index.push(to.get(corner));
  }
  return out;
}

/**
 * A crown: cards with a cluster of leaves on each. Every card gets a number of its own, so it
 * flutters as one, and a guess at how open it is to the sky: the ones inside are darker.
 */
function crown({ position, normal, uv, index }, cell) {
  const cards = new Map();
  cardsOf({ position, index }).forEach((key, i) => {
    if (!cards.has(key)) cards.set(key, { corners: [], centre: [0, 0, 0], normal: [0, 0, 0] });
    cards.get(key).corners.push(i);
  });
  const list = [...cards.values()];
  for (const one of list) {
    for (const i of one.corners) {
      for (let n = 0; n < 3; n += 1) {
        one.centre[n] += position[i * 3 + n] / one.corners.length;
        one.normal[n] += normal[i * 3 + n] / one.corners.length;
      }
    }
  }
  for (const one of list) {
    // How many cards stand between this one and the open air, along the way it faces.
    let before = 0;
    for (const other of list) {
      const way = other.centre.map((value, n) => value - one.centre[n]);
      const ahead = way[0] * one.normal[0] + way[1] * one.normal[1] + way[2] * one.normal[2];
      if (ahead < 0.25 || ahead > 3) continue;
      const aside = Math.sqrt(Math.max(0, way[0] ** 2 + way[1] ** 2 + way[2] ** 2 - ahead ** 2));
      if (aside < 0.8) before += 1 - ahead / 3;
    }
    one.open = 1 / (1 + before * 0.16);
  }
  const colour = new Float64Array((position.length / 3) * 4).fill(1);
  const placed = new Float64Array(uv.length);
  list.forEach((one, n) => {
    for (const i of one.corners) {
      colour.set([one.open, (n * 0.618034) % 1, 0, 1], i * 4);
      placed.set(inCell(cell, uv[i * 2], uv[i * 2 + 1]), i * 2);
    }
  });
  return { position, normal, uv: placed, colour, index, list };
}

/** A crown for far away: its outermost cards, larger, so it keeps its shape with a quarter of them. */
function farCrown({ position, normal, uv, colour, index, list }, part, grow) {
  const kept = [...list]
    .sort((a, b) => b.open - a.open || a.centre[1] - b.centre[1])
    .filter((_, n) => n % Math.round(1 / part) === 0);
  const to = new Map();
  const far = { position: [], normal: [], uv: [], colour: [], index: [] };
  for (const { corners, centre } of kept) {
    for (const i of corners) {
      to.set(i, far.position.length / 3);
      for (let n = 0; n < 3; n += 1) {
        far.position.push(centre[n] + (position[i * 3 + n] - centre[n]) * grow);
        far.normal.push(normal[i * 3 + n]);
      }
      far.uv.push(uv[i * 2], uv[i * 2 + 1]);
      far.colour.push(...colour.slice(i * 4, i * 4 + 4));
    }
  }
  for (let i = 0; i < index.length; i += 3) {
    if (to.has(index[i])) far.index.push(...[0, 1, 2].map((n) => to.get(index[i + n])));
  }
  return far;
}

/**
 * The pine's boughs, whole again. In the kit some of them are loose triangles: each would flutter
 * by itself, and none of them could be left out.
 */
function mended({ position, normal, uv, index }) {
  const places = new Map();
  const to = [];
  const out = { position: [], normal: [], uv: [], index: [] };
  for (let i = 0; i < position.length / 3; i += 1) {
    const here = [...position.slice(i * 3, i * 3 + 3), ...uv.slice(i * 2, i * 2 + 2)];
    const key = here.map((value) => Math.round(value * 1000)).join();
    if (!places.has(key)) {
      places.set(key, out.position.length / 3);
      out.position.push(...position.slice(i * 3, i * 3 + 3));
      out.normal.push(...normal.slice(i * 3, i * 3 + 3));
      out.uv.push(...uv.slice(i * 2, i * 2 + 2));
    }
    to.push(places.get(key));
  }
  out.index = Array.from(index, (corner) => to[corner]);
  return out;
}

/** A pine for far away: every bough, with fewer corners. Without one of them there'd be a gap. */
function farPine(full, triangles) {
  const index = simplifySheet(full, triangles, 0.4);
  const kept = [...new Set(index)];
  const to = new Map(kept.map((corner, n) => [corner, n]));
  const pick = (values, parts) =>
    kept.flatMap((corner) => [...values.slice(corner * parts, (corner + 1) * parts)]);
  return {
    position: pick(full.position, 3),
    normal: pick(full.normal, 3),
    uv: pick(full.uv, 2),
    colour: pick(full.colour, 4),
    index: Array.from(index, (corner) => to.get(corner)),
  };
}

const solid = (shape) => ({ ...shape, normal: smoothNormals(shape) });

/** Outlines of leaves, as distances to the edge: they stay smooth at a fraction of the size. */
async function leafPicture(kit) {
  const { createRequire } = await import('node:module');
  const { chromium } = createRequire(resolve(game, '../../../package.json'))('@playwright/test');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const url = (name) =>
      `data:image/png;base64,${readFileSync(join(kit, `${name}.png`)).toString('base64')}`;
    const sources = [
      { src: url('Leaves_NormalTree_C'), cell: CELLS.pointed, from: [0, 0, 1, 1] },
      { src: url('Leaves_TwistedTree_C'), cell: CELLS.round, from: [0, 0, 1, 1] },
      { src: url('Leaf_Pine_C'), cell: CELLS.pine, from: [0, 0, 1, 1] },
      // The kit keeps this one beside others, whose edges come along: only the leaf itself stays.
      { src: url('Leaves'), cell: CELLS.fern, from: FERN, whole: true },
    ];
    const encoded = await page.evaluate(async (list) => {
      const LARGE = 1024;
      const SMALL = 256;
      const SPREAD = 40;
      const picture = new OffscreenCanvas(2 * SMALL, 2 * SMALL);
      const paint = picture.getContext('2d');
      /** The squared distance to the nearest marked pixel, one line at a time. */
      const line = (from) => {
        const n = from.length;
        const to = new Float64Array(n);
        const at = new Int32Array(n);
        const edge = new Float64Array(n + 1);
        let k = 0;
        edge[0] = -Infinity;
        edge[1] = Infinity;
        for (let q = 1; q < n; q += 1) {
          let s;
          do {
            const v = at[k];
            s = (from[q] + q * q - (from[v] + v * v)) / (2 * q - 2 * v);
          } while (s <= edge[k] && --k > -1);
          k += 1;
          at[k] = q;
          edge[k] = s;
          edge[k + 1] = Infinity;
        }
        k = 0;
        for (let q = 0; q < n; q += 1) {
          while (edge[k + 1] < q) k += 1;
          to[q] = (q - at[k]) ** 2 + from[at[k]];
        }
        return to;
      };
      const distances = (marked) => {
        const far = Float64Array.from(marked, (is) => (is ? 0 : 1e9));
        for (let x = 0; x < LARGE; x += 1) {
          const column = new Float64Array(LARGE);
          for (let y = 0; y < LARGE; y += 1) column[y] = far[y * LARGE + x];
          line(column).forEach((value, y) => (far[y * LARGE + x] = value));
        }
        for (let y = 0; y < LARGE; y += 1) {
          far.set(line(far.slice(y * LARGE, (y + 1) * LARGE)), y * LARGE);
        }
        return far;
      };
      /** What hangs together with the middle of the picture. */
      const middlePiece = (inside) => {
        const kept = new Array(inside.length).fill(false);
        const next = [(LARGE / 2) * LARGE + LARGE / 2];
        while (next.length > 0) {
          const i = next.pop();
          if (!inside[i] || kept[i]) continue;
          kept[i] = true;
          const x = i % LARGE;
          if (x > 0) next.push(i - 1);
          if (x < LARGE - 1) next.push(i + 1);
          if (i >= LARGE) next.push(i - LARGE);
          if (i < LARGE * (LARGE - 1)) next.push(i + LARGE);
        }
        return kept;
      };
      for (const { src, cell, from, whole } of list) {
        const image = await createImageBitmap(await (await fetch(src)).blob());
        const large = new OffscreenCanvas(LARGE, LARGE).getContext('2d', {
          willReadFrequently: true,
        });
        const [x, y, w, h] = from;
        large.drawImage(
          image,
          x * image.width,
          y * image.height,
          w * image.width,
          h * image.height,
          0,
          0,
          LARGE,
          LARGE,
        );
        const { data } = large.getImageData(0, 0, LARGE, LARGE);
        const solid = Array.from({ length: LARGE * LARGE }, (_, i) => data[i * 4 + 3] > 127);
        const inside = whole ? middlePiece(solid) : solid;
        const toInside = distances(inside);
        const toOutside = distances(inside.map((is) => !is));
        const small = new ImageData(SMALL, SMALL);
        const step = LARGE / SMALL;
        for (let i = 0; i < SMALL * SMALL; i += 1) {
          const px = Math.floor((i % SMALL) * step + step / 2);
          const py = Math.floor(Math.floor(i / SMALL) * step + step / 2);
          const k = py * LARGE + px;
          const distance = Math.sqrt(toOutside[k]) - Math.sqrt(toInside[k]);
          const value = 255 * Math.min(1, Math.max(0, 0.5 + distance / (2 * SPREAD)));
          small.data.set([value, value, value, 255], i * 4);
        }
        paint.putImageData(small, cell[0] * SMALL, cell[1] * SMALL);
      }
      const blob = await picture.convertToBlob({ type: 'image/webp', quality: 0.82 });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      return btoa(String.fromCharCode(...bytes));
    }, sources);
    return Buffer.from(encoded, 'base64');
  } finally {
    await browser.close();
  }
}

/** The fern's leaf in the kit's picture of leaves: left, top, width, height. */
const FERN = [0.005, 0.43, 0.3, 0.57];

async function nature() {
  const zip = original('stylized_nature_megakitstandard.zip');
  const kit = mkdtempSync(join(tmpdir(), 'inner-journey-'));
  try {
    execFileSync('unzip', ['-q', '-o', zip, 'glTF/*', '-d', kit]);
    // The zip says that its folder can't be written to, and then it can't be deleted either.
    execFileSync('chmod', ['-R', 'u+rwX', kit]);
    const models = join(kit, 'glTF');
    const load = (name) => primitives(readGltf(join(models, `${name}.gltf`)), 0);
    const writer = new Writer();
    const count = ({ index }) => index.length / 3;

    for (const [name, { from, leaves, trunk }] of Object.entries(TREES)) {
      const parts = load(from);
      const wood = weld(parts.find(({ material }) => material.startsWith('Bark')));
      const near = solid(simplify(wood, trunk));
      const far = solid(simplify(wood, Math.round(trunk / 7), 0.4));
      writer.thing(`${name}-trunk`, near);
      writer.thing(`${name}-trunk-far`, far);
      let told = `trunk ${count(near)}, far ${count(far)}`;
      if (leaves) {
        const pine = leaves === 'pine';
        const cards = parts.find(({ material }) => !material.startsWith('Bark'));
        const full = crown(pine ? mended(cards) : cards, CELLS[leaves]);
        const few = pine ? farPine(full, 340) : farCrown(full, 0.25, 1.85);
        writer.thing(`${name}-leaves`, full);
        writer.thing(`${name}-leaves-far`, few);
        told += `; leaves ${count(full)}, far ${count(few)}`;
      }
      console.log(`  ${name}: ${told}`);
    }
    BOULDERS.forEach((name, i) => {
      const [boulder] = load(name);
      writer.thing(`boulder-${i}`, { ...boulder, uv: undefined });
      // For the sides of the islands, which nobody comes close to.
      const far = solid(simplify(weld(boulder), 84, 0.3));
      writer.thing(`boulder-${i}-far`, far);
      console.log(`  boulder-${i}: ${count(boulder)}, far ${count(far)}`);
    });
    PEBBLES.forEach((name, i) => {
      writer.thing(`pebble-${i}`, solid(simplify(weld(load(name)[0]), 26, 0.05)));
    });
    STEPS.forEach((name, i) => {
      writer.thing(`step-${i}`, solid(simplify(weld(load(name)[0]), 90, 0.05)));
    });
    const fern = everyOther(load('Fern_1')[0]);
    const [left, top, width, height] = FERN;
    const uv = new Float64Array(fern.uv.length);
    const colour = new Float64Array((fern.uv.length / 2) * 4).fill(1);
    for (let i = 0; i < uv.length; i += 2) {
      uv.set(inCell(CELLS.fern, (fern.uv[i] - left) / width, (fern.uv[i + 1] - top) / height), i);
      // Darker towards the heart of the plant.
      const out = Math.hypot(fern.position[(i / 2) * 3], fern.position[(i / 2) * 3 + 2]);
      colour[(i / 2) * 4] = Math.min(1, 0.35 + out * 0.3);
    }
    writer.thing('fern', { ...fern, uv, colour });
    console.log(`  fern: ${count(fern)}`);
    writer.thing('bush', farCrown(crown(load('Bush_Common')[0], CELLS.round), 0.34, 1.4));
    save('nature.glb', writer.bytes());
    save('leaves.webp', await leafPicture(models));
  } finally {
    rmSync(kit, { recursive: true, force: true });
  }
}

function traveller() {
  const writer = new Writer();
  for (const line of wanderer(readGltf(original('Rogue_Hooded.glb')), writer))
    console.log(`  ${line}`);
  save('wanderer.glb', writer.bytes());
}

/** The stretches were chosen by their spectrograms: no voices, traffic or handling. */
function sound() {
  for (const [name, source, how] of [
    // A small river going over a low step.
    [
      'river.m4a',
      'park_ambience_river.wav',
      { from: 187, seconds: 39, cut: 110, rms: -24, bitrate: 80000 },
    ],
    // One bird at a time, with gaps between its songs. It begins and ends in a gap.
    ['birds.m4a', '0097.mp3', { from: 4, seconds: 54, cut: 1300, peak: -12, bitrate: 64000 }],
  ]) {
    const { bytes, told } = recording(original(source), how);
    save(name, bytes);
    console.log(`  ${told}`);
  }
}

await MeshoptSimplifier.ready;
const jobs = { nature, wanderer: traveller, sound };
for (const [name, job] of Object.entries(jobs)) {
  if (only.length === 0 || only.includes(name)) await job();
}
