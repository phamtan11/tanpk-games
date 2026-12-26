/**
 * A piece of cloth: points in a grid, each held to its neighbours, that fall, blow in the wind and
 * stay outside the body they hang on. It knows nothing of the screen, so it can be tested: cloth
 * must never stretch, tear or get lost, whatever a slow computer does to the time between frames.
 *
 * The first rows are held in place, by the shoulders. Every point is where it is and where it was:
 * the difference is its speed.
 */

export interface Cloth {
  readonly columns: number;
  readonly rows: number;
  /** How many points are held: the first rows. */
  readonly held: number;
  /** x, y and z of every point, row after row, in metres. */
  readonly position: Float32Array;
  readonly before: Float32Array;
  /** How long each thread is: to the next column, to the next row, and across. */
  readonly along: Float32Array;
  readonly down: Float32Array;
  readonly cross: Float32Array;
  /** From the last held row to each point, along its column: nothing hangs further than this. */
  readonly reach: Float32Array;
}

/** What the cloth can't go into: x, y, z and a radius, four numbers for each ball. */
export type Balls = Float32Array;

export interface ClothStep {
  /** Where the held rows are now: x, y and z for each point. */
  readonly held: Float32Array;
  readonly balls: Balls;
  /** The height of the ground. */
  readonly floor: number;
  /** The wind, in metres per second. */
  readonly wind: { readonly x: number; readonly y: number; readonly z: number };
  /**
   * How long the cloth hangs, as a part of its whole length: 1 if it isn't given. Someone who sits
   * down gathers it up, or half of it would lie in a heap on the ground.
   */
  readonly length?: number;
}

const GRAVITY = 7.5;
/** How much of the air's speed the cloth takes on in one step. */
const DRAG = 0.014;
/** Steps a second, always the same, so it moves alike on every computer. */
export const CLOTH_STEP = 1 / 90;
const ROUNDS = 4;

const distance = (values: Float32Array, a: number, b: number) =>
  Math.hypot(
    values[a * 3]! - values[b * 3]!,
    values[a * 3 + 1]! - values[b * 3 + 1]!,
    values[a * 3 + 2]! - values[b * 3 + 2]!,
  );

/** Cloth at rest in the shape it's given: a point for every column and row. */
export function createCloth(
  columns: number,
  rows: number,
  heldRows: number,
  shape: (column: number, row: number) => readonly [number, number, number],
): Cloth {
  const count = columns * rows;
  const position = new Float32Array(count * 3);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < columns; c += 1) position.set(shape(c, r), (r * columns + c) * 3);
  }
  const cloth: Cloth = {
    columns,
    rows,
    held: columns * heldRows,
    position,
    before: position.slice(),
    along: new Float32Array(count),
    down: new Float32Array(count),
    cross: new Float32Array(count * 2),
    reach: new Float32Array(count),
  };
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < columns; c += 1) {
      const n = r * columns + c;
      if (c < columns - 1) cloth.along[n] = distance(position, n, n + 1);
      if (r < rows - 1) cloth.down[n] = distance(position, n, n + columns);
      if (c < columns - 1 && r < rows - 1) {
        cloth.cross[n * 2] = distance(position, n, n + columns + 1);
        cloth.cross[n * 2 + 1] = distance(position, n + 1, n + columns);
      }
      cloth.reach[n] = r < heldRows ? 0 : cloth.reach[n - columns]! + cloth.down[n - columns]!;
    }
  }
  return cloth;
}

/** Puts the cloth somewhere at once, hanging still. */
export function hangCloth(cloth: Cloth, points: Float32Array): void {
  cloth.position.set(points);
  cloth.before.set(points);
}

/** How much of a turn the hem goes along with. The rest is what makes a cloak swing. */
const HEM_TURNS = 0.75;

/**
 * Whoever wears it turns round, about a line straight up through x and z. The cloth goes round with
 * them, a little less the lower it hangs: they turn faster than threads could pull it along, and it
 * would go right through them.
 */
export function turnCloth(cloth: Cloth, x: number, z: number, angle: number): void {
  if (angle === 0) return;
  const { position, before, columns, rows, held } = cloth;
  const first = held / columns;
  for (let r = first; r < rows; r += 1) {
    const share = 1 - ((1 - HEM_TURNS) * (r - first + 1)) / (rows - first);
    const [sin, cos] = [Math.sin(angle * share), Math.cos(angle * share)];
    for (let i = r * columns * 3; i < (r + 1) * columns * 3; i += 3) {
      for (const points of [position, before]) {
        const [dx, dz] = [points[i]! - x, points[i + 2]! - z];
        points[i] = x + dx * cos + dz * sin;
        points[i + 2] = z - dx * sin + dz * cos;
      }
    }
  }
}

/** Brings two points to their distance. The held ones don't give way. */
function hold(
  { position, held }: Cloth,
  a: number,
  b: number,
  length: number,
  strength: number,
): void {
  const [i, j] = [a * 3, b * 3];
  const dx = position[j]! - position[i]!;
  const dy = position[j + 1]! - position[i + 1]!;
  const dz = position[j + 2]! - position[i + 2]!;
  const now = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  const free = (a >= held ? 1 : 0) + (b >= held ? 1 : 0);
  if (free === 0) return;
  const part = (((now - length) / now) * strength) / free;
  if (a >= held) {
    position[i]! += dx * part;
    position[i + 1]! += dy * part;
    position[i + 2]! += dz * part;
  }
  if (b >= held) {
    position[j]! -= dx * part;
    position[j + 1]! -= dy * part;
    position[j + 2]! -= dz * part;
  }
}

/** One step of `CLOTH_STEP` seconds. */
export function stepCloth(cloth: Cloth, { held, balls, floor, wind, length = 1 }: ClothStep): void {
  const { position, before, columns, rows, along, down, cross, reach, held: first } = cloth;
  const count = columns * rows;
  const dt = CLOTH_STEP;
  /** What a thread across a piece loses when the threads down get shorter. */
  const less = 1 - length * length;
  const shorter = (across: number, low: number) =>
    less === 0 ? across : Math.sqrt(Math.max(0, across * across - low * low * less));
  for (let i = 0; i < first * 3; i += 1) before[i] = position[i] = held[i]!;
  for (let n = first; n < count; n += 1) {
    const i = n * 3;
    // The lower the cloth hangs, the more the wind has of it.
    const loose = Math.floor(n / columns) / (rows - 1);
    for (let axis = 0; axis < 3; axis += 1) {
      const now = position[i + axis]!;
      const speed = (now - before[i + axis]!) * (1 - DRAG);
      const air = axis === 0 ? wind.x : axis === 1 ? wind.y : wind.z;
      before[i + axis] = now;
      position[i + axis] =
        now + speed + air * loose * DRAG * dt - (axis === 1 ? GRAVITY * dt * dt : 0);
    }
  }
  for (let round = 0; round < ROUNDS; round += 1) {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < columns; c += 1) {
        const n = r * columns + c;
        if (r < rows - 1) hold(cloth, n, n + columns, down[n]! * length, 1);
        if (c < columns - 1) hold(cloth, n, n + 1, along[n]!, 0.9);
        if (c < columns - 1 && r < rows - 1) {
          hold(cloth, n, n + columns + 1, shorter(cross[n * 2]!, down[n]!), 0.35);
          hold(cloth, n + 1, n + columns, shorter(cross[n * 2 + 1]!, down[n]!), 0.35);
        }
      }
    }
    // The first free row lies under what holds the cloth: nothing pushes it but its threads.
    for (let n = first + columns; n < count; n += 1) {
      const i = n * 3;
      for (let b = 0; b < balls.length; b += 4) {
        const dx = position[i]! - balls[b]!;
        const dy = position[i + 1]! - balls[b + 1]!;
        const dz = position[i + 2]! - balls[b + 2]!;
        const radius = balls[b + 3]!;
        const square = dx * dx + dy * dy + dz * dz;
        if (square >= radius * radius || square < 1e-10) continue;
        const out = radius / Math.sqrt(square);
        position[i] = balls[b]! + dx * out;
        position[i + 1] = balls[b + 1]! + dy * out;
        position[i + 2] = balls[b + 2]! + dz * out;
      }
      if (position[i + 1]! < floor) {
        position[i + 1] = floor;
        // It drags on the ground instead of sliding over it.
        before[i]! += (position[i]! - before[i]!) * 0.3;
        before[i + 2]! += (position[i + 2]! - before[i + 2]!) * 0.3;
      }
    }
  }
  // Whatever happened, no point is further from the shoulder than its thread is long.
  for (let n = first; n < count; n += 1) {
    const [i, top] = [n * 3, (first - columns + (n % columns)) * 3];
    const dx = position[i]! - position[top]!;
    const dy = position[i + 1]! - position[top + 1]!;
    const dz = position[i + 2]! - position[top + 2]!;
    const now = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const most = reach[n]! * length * 1.04;
    if (now <= most) continue;
    const back = most / now;
    position[i] = position[top]! + dx * back;
    position[i + 1] = position[top + 1]! + dy * back;
    position[i + 2] = position[top + 2]! + dz * back;
  }
}

/** Which way the cloth faces at every point, from its neighbours. */
export function clothNormals({ position, columns, rows }: Cloth, normal: Float32Array): void {
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < columns; c += 1) {
      const n = r * columns + c;
      const left = (c > 0 ? n - 1 : n) * 3;
      const right = (c < columns - 1 ? n + 1 : n) * 3;
      const up = (r > 0 ? n - columns : n) * 3;
      const low = (r < rows - 1 ? n + columns : n) * 3;
      const ax = position[right]! - position[left]!;
      const ay = position[right + 1]! - position[left + 1]!;
      const az = position[right + 2]! - position[left + 2]!;
      const bx = position[low]! - position[up]!;
      const by = position[low + 1]! - position[up + 1]!;
      const bz = position[low + 2]! - position[up + 2]!;
      const x = ay * bz - az * by;
      const y = az * bx - ax * bz;
      const z = ax * by - ay * bx;
      const size = Math.sqrt(x * x + y * y + z * z) || 1;
      normal[n * 3] = x / size;
      normal[n * 3 + 1] = y / size;
      normal[n * 3 + 2] = z / size;
    }
  }
}
