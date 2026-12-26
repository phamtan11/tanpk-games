/**
 * When the Guide comes, and what for: six times on the way it says a line, each once. At the two
 * puzzles it waits until someone has been there for a while, and comes again without a word if
 * they still are (docs/inner-journey/game-design.md, "The Guide").
 */
import type { AreaId, LineId } from '../content/ids.ts';
import { CRYSTALS, STONES, type Point } from '../content/river.ts';

/**
 * How long it lets someone look around before it speaks, in seconds. The area's name is gone by
 * then, and on the shore they've had the time to read how to walk.
 */
const FIRST = { shore: 8, path: 4.6, river: 4.6, falls: 4.6 } as const;
/** How long someone tries by themselves, in seconds. */
export const PATIENCE = { stones: 45, light: 60 } as const;
/** How near the pieces of a puzzle someone is trying, in metres. */
const TRYING = 9;

export interface Waiting {
  /** Seconds in this area since it was entered. */
  readonly area: AreaId;
  readonly here: number;
  /** Seconds near each puzzle, unsolved. */
  readonly stones: number;
  readonly light: number;
}

export const NOT_YET: Waiting = { area: 'shore', here: 0, stones: 0, light: 0 };

export interface Situation extends Point {
  readonly area: AreaId;
  readonly heard: readonly LineId[];
  /** Whether each puzzle is still open to be solved. */
  readonly trying: { readonly stones: boolean; readonly light: boolean };
}

const near = ({ x, z }: Point, places: readonly Point[]) =>
  places.some((place) => Math.hypot(place.x - x, place.z - z) < TRYING);

export interface Call {
  readonly line: LineId;
  /** Said for the first time. If not, the Guide only shows the way again. */
  readonly speaks: boolean;
}

/** Some time goes by. If it's time for the Guide to come, says what for. */
export function wait(
  waiting: Waiting,
  now: Situation,
  delta: number,
): { readonly waiting: Waiting; readonly call?: Call } {
  const next = {
    area: now.area,
    here: now.area === waiting.area ? waiting.here + delta : 0,
    stones: waiting.stones + (now.trying.stones && near(now, Object.values(STONES)) ? delta : 0),
    light: waiting.light + (now.trying.light && near(now, Object.values(CRYSTALS)) ? delta : 0),
  };
  const { area, here } = next;
  // By the river it shows where to cross: nobody needs that who has been across.
  const needed = area !== 'river' || now.trying.stones;
  if (needed && here >= FIRST[area] && !now.heard.includes(area)) {
    return { waiting: next, call: { line: area, speaks: true } };
  }
  for (const line of ['stones', 'light'] as const) {
    if (next[line] < PATIENCE[line] || !now.trying[line]) continue;
    return {
      waiting: { ...next, [line]: 0 },
      call: { line, speaks: !now.heard.includes(line) },
    };
  }
  return { waiting: next };
}

/** How long a line stays, in seconds: long enough to read it twice, without hurrying. */
export const readingTime = (text: string): number => Math.max(4.5, 1.5 + (2 * text.length) / 16);
