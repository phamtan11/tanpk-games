/**
 * A line that winds through the land: the river, or the path. The layout gives a few points
 * (content/river.ts); a course runs a smooth curve through them, carries whatever numbers they
 * have along with it, and says which part of it is nearest to a place.
 */

/** A point of the layout, with any other numbers that change along the way. */
export type CoursePoint<K extends string> = Readonly<Record<K | 'x' | 'z', number>>;

/** A place on the course: how far down it is, in metres, and the way the course runs there. */
export type CoursePlace<K extends string> = Readonly<
  Record<K | 'x' | 'z' | 'along' | 'dx' | 'dz', number>
>;

export interface Nearest<K extends string> {
  readonly place: CoursePlace<K>;
  /** In metres. */
  readonly distance: number;
  /** -1 on the left of someone going along the course, 1 on the right. */
  readonly side: -1 | 1;
}

export interface Course<K extends string> {
  /** In metres. */
  readonly length: number;
  /** The course after so many metres. */
  at(along: number): CoursePlace<K>;
  nearest(x: number, z: number): Nearest<K>;
}

/** The distance between two of the places it's kept as. */
const SPACING = 0.5;
/** Steps of the course that are ruled out together, when they're too far away to be nearest. */
const GROUP = 8;

/** A Catmull-Rom curve: it passes through b and c, with a and d deciding how it bends. */
const curve = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 *
  (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A number out of an array that's known to have it. */
const get = (values: ArrayLike<number>, i: number) => values[i] as number;

export function createCourse<K extends string>(
  points: readonly CoursePoint<K>[],
  keys: readonly K[],
): Course<K> {
  if (points.length < 2) throw new RangeError('A course needs at least two points');
  const names: readonly (K | 'x' | 'z')[] = ['x', 'z', ...keys];

  // The curve in small steps, each knowing how far along it is.
  const fine = names.map((): number[] => []);
  const walked: number[] = [];
  const [fineX, fineZ] = fine as [number[], number[]];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [b, c] = [points[i]!, points[i + 1]!];
    const [a, d] = [points[i - 1] ?? b, points[i + 2] ?? c];
    const steps = Math.max(4, Math.ceil((4 * Math.hypot(c.x - b.x, c.z - b.z)) / SPACING));
    for (let step = i === 0 ? 0 : 1; step <= steps; step += 1) {
      const t = step / steps;
      const eased = t * t * (3 - 2 * t);
      names.forEach((name, n) => {
        // The line bends between its points. The other numbers go from one point's to the next's
        // and never past them, so a width or a level is always one the layout means.
        const value =
          n < 2 ? curve(a[name], b[name], c[name], d[name], t) : mix(b[name], c[name], eased);
        fine[n]!.push(value);
      });
      const last = fineX.length - 1;
      const stride =
        last === 0
          ? 0
          : Math.hypot(
              get(fineX, last) - get(fineX, last - 1),
              get(fineZ, last) - get(fineZ, last - 1),
            );
      walked.push((walked.at(-1) ?? 0) + stride);
    }
  }
  const length = walked.at(-1) ?? 0;

  // The same curve, as evenly spaced places.
  const count = Math.max(2, Math.round(length / SPACING) + 1);
  const values = names.map(() => new Float64Array(count));
  for (let i = 0, from = 0; i < count; i += 1) {
    const along = (length * i) / (count - 1);
    while (from < walked.length - 2 && get(walked, from + 1) < along) from += 1;
    const step = get(walked, from + 1) - get(walked, from);
    const t = step > 0 ? Math.min(1, (along - get(walked, from)) / step) : 0;
    values.forEach((row, n) => {
      row[i] = mix(get(fine[n]!, from), get(fine[n]!, from + 1), t);
    });
  }
  const [xs, zs] = values as [Float64Array, Float64Array];
  const dxs = new Float64Array(count);
  const dzs = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    const [before, after] = [Math.max(0, i - 1), Math.min(count - 1, i + 1)];
    const dx = get(xs, after) - get(xs, before);
    const dz = get(zs, after) - get(zs, before);
    const size = Math.hypot(dx, dz) || 1;
    dxs[i] = dx / size;
    dzs[i] = dz / size;
  }

  // The middle of each group of steps, and how far its steps reach from there.
  const groups = Array.from({ length: Math.ceil((count - 1) / GROUP) }, (_, g) => {
    const first = g * GROUP;
    const last = Math.min(count - 1, first + GROUP);
    const middle = Math.round((first + last) / 2);
    const [x, z] = [get(xs, middle), get(zs, middle)];
    let radius = 0;
    for (let i = first; i <= last; i += 1) {
      radius = Math.max(radius, Math.hypot(get(xs, i) - x, get(zs, i) - z));
    }
    return { first, last, x, z, radius };
  });

  /** The place a part of the way from one kept place to the next. */
  const between = (i: number, t: number): CoursePlace<K> => {
    const from = (row: ArrayLike<number>) => mix(get(row, i), get(row, i + 1), t);
    const place: Record<string, number> = {
      along: ((i + t) * length) / (count - 1),
      dx: from(dxs),
      dz: from(dzs),
    };
    names.forEach((name, n) => {
      place[name] = from(values[n]!);
    });
    return place as CoursePlace<K>;
  };

  return {
    length,
    at(along) {
      const at = Math.min(1, Math.max(0, along / length)) * (count - 1);
      const i = Math.min(count - 2, Math.floor(at));
      return between(i, at - i);
    },
    nearest(x, z) {
      let best = 0;
      let bestT = 0;
      let bestSquare = Infinity;
      // No place on the course can be further than this from the nearest one.
      let within = Infinity;
      for (const group of groups) {
        within = Math.min(within, Math.hypot(x - group.x, z - group.z) + group.radius);
      }
      for (const { first, last, x: gx, z: gz, radius } of groups) {
        if (Math.hypot(x - gx, z - gz) - radius > within) continue;
        for (let i = first; i < last; i += 1) {
          const ax = get(xs, i);
          const az = get(zs, i);
          const ex = get(xs, i + 1) - ax;
          const ez = get(zs, i + 1) - az;
          const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
          const square = (ax + ex * t - x) ** 2 + (az + ez * t - z) ** 2;
          if (square < bestSquare) {
            best = i;
            bestT = t;
            bestSquare = square;
          }
        }
      }
      const place = between(best, bestT);
      const cross = place.dx * (z - place.z) - place.dz * (x - place.x);
      return { place, distance: Math.sqrt(bestSquare), side: cross < 0 ? -1 : 1 };
    },
  };
}
