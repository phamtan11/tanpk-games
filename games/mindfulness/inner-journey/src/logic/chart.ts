/**
 * The small drawing of the river in the journal: the islands from above, with the way upstream
 * going to the right. It's drawn from the map itself, so its coasts are the ones that were walked
 * along. Only what has been visited is in it.
 */
import { AREA_IDS, type AreaId, type FragmentId } from '../content/ids.ts';
import { FRAGMENTS, ISLANDS, type WalkedId } from '../content/river.ts';
import { FOUND_ON } from './gates.ts';
import { createTerrain } from './terrain.ts';

/** The drawing's size, in metres. */
export const CHART = { width: 196, height: 92 } as const;

export interface ChartIsland {
  readonly id: WalkedId;
  /** Its coast and its water, as SVG paths. */
  readonly coast: string;
  readonly river: string | undefined;
  /** The path, as a line. */
  readonly path: string;
}

export interface Chart {
  readonly islands: readonly ChartIsland[];
  /** Where each fragment lay. */
  readonly found: readonly { readonly id: FragmentId; readonly x: number; readonly y: number }[];
  /** Where the river comes from, out of the mist. Not once the walk has been to its beginning. */
  readonly beyond: { readonly x: number; readonly y: number } | undefined;
}

/** From the map to the drawing: upstream is to the right, and east is down. */
const place = (x: number, z: number) => ({ x: 24 - z, y: x + 34 });
const point = (x: number, z: number): string => {
  const at = place(x, z);
  return `${at.x.toFixed(1)} ${at.y.toFixed(1)}`;
};

/** The coast, in steps of a few degrees. */
const STEPS = 60;

const drawn = new Map<WalkedId, ChartIsland>();
function draw(id: WalkedId): ChartIsland {
  const known = drawn.get(id);
  if (known) return known;
  const { reach, river, island } = createTerrain(ISLANDS[id]);
  const { x, z } = island.centre;
  const coast = Array.from({ length: STEPS }, (_, i) => {
    const angle = (2 * Math.PI * i) / STEPS;
    const far = reach(angle);
    return point(x + Math.cos(angle) * far, z + Math.sin(angle) * far);
  });
  let water: string | undefined;
  if (river) {
    const count = Math.ceil(river.length / 3);
    const places = Array.from({ length: count + 1 }, (_, i) =>
      river.at((river.length * i) / count),
    );
    const bank = (side: 1 | -1) =>
      places.map((at) => point(at.x - side * at.dz * at.half, at.z + side * at.dx * at.half));
    water = `M${[...bank(1), ...bank(-1).reverse()].join('L')}Z`;
  }
  const path = [island.path, island.branch ?? []]
    .filter(({ length }) => length > 1)
    .map((points) => `M${points.map((at) => point(at.x, at.z)).join('L')}`)
    .join('');
  const one = { id, coast: `M${coast.join('L')}Z`, river: water, path };
  drawn.set(id, one);
  return one;
}

/** What there is to draw of a walk that has come this far. */
export function chartOf(visited: readonly AreaId[], fragments: readonly FragmentId[]): Chart {
  const been = new Set<WalkedId>([...visited, ...fragments.map((id) => FOUND_ON[id])]);
  const last = [...AREA_IDS].reverse().find((id) => visited.includes(id)) ?? 'shore';
  const source = ISLANDS[last].river[0];
  return {
    islands: (['shore', 'path', 'river', 'islet', 'falls'] as const)
      .filter((id) => been.has(id))
      .map(draw),
    found: fragments.map((id) => ({ id, ...place(FRAGMENTS[id].x, FRAGMENTS[id].z) })),
    beyond: last === 'falls' || !source ? undefined : place(source.x, source.z),
  };
}
