/** The graphics levels (docs/inner-journey/technical-spec.md, "Graphics quality"). */
import type { QualitySetting } from '../logic/save.ts';

export type Quality = Exclude<QualitySetting, 'auto'>;

export interface Level {
  /** Drawing more pixels than this per CSS pixel costs a lot and shows little. */
  readonly pixelRatio: number;
  /** The most pixels in all, in millions, for a window as large as a wall. */
  readonly pixels: number;
  /** The side of the shadow map in pixels. 0 is no map: only the Wanderer has a shadow, a simple one. */
  readonly shadows: number;
  /** How much of the meadow is drawn, 0 to 1. */
  readonly grass: number;
  /** Specks of dust in the sun. */
  readonly motes: number;
  /** The sun breaks into sparks on the water. */
  readonly sparkles: boolean;
}

export const LEVELS: Readonly<Record<Quality, Level>> = {
  low: { pixelRatio: 1, pixels: 2, shadows: 0, grass: 0.16, motes: 60, sparkles: false },
  medium: { pixelRatio: 1.25, pixels: 2.6, shadows: 1024, grass: 0.4, motes: 200, sparkles: false },
  high: { pixelRatio: 1.5, pixels: 3.8, shadows: 2048, grass: 0.8, motes: 400, sparkles: true },
};

/** How many pixels are drawn for each CSS pixel of a canvas this large. */
export const pixelRatio = (level: Level, width: number, height: number, device: number): number =>
  Math.min(
    device,
    level.pixelRatio,
    Math.max(0.6, Math.sqrt((level.pixels * 1e6) / (width * height))),
  );

/** Auto starts at High, or at Medium on a phone, and steps down from there if it has to. */
export const resolveQuality = (setting: QualitySetting, phone: boolean): Quality =>
  setting === 'auto' ? (phone ? 'medium' : 'high') : setting;

/** A small screen that's touched: where heat and battery matter most. */
export const isPhone = (): boolean =>
  matchMedia('(pointer: coarse) and (max-width: 900px)').matches;

const DOWN: Readonly<Record<Quality, Quality | undefined>> = {
  high: 'medium',
  medium: 'low',
  low: undefined,
};
/** The slowest a frame may be, as the middle one of a while, before Auto steps down. */
const SLOW_FRAME = 0.02;
/** How long it looks before it judges, in seconds. */
const WHILE = 2;

export interface Governor {
  readonly quality: Quality;
  /** Takes the time of one frame. Returns true when the level has just gone down. */
  frame(seconds: number): boolean;
  /** Forgets what it has seen: after a pause, or when the picture has changed. */
  rest(): void;
}

/**
 * Auto: it watches how long the frames take and steps down when this computer can't keep up. It
 * never steps up again, or the picture would keep changing.
 */
export function createGovernor(start: Quality): Governor {
  let quality = start;
  let seen: number[] = [];
  let watched = 0;
  return {
    get quality() {
      return quality;
    },
    frame(seconds) {
      // The first frame after a start, or a tab that was away: nothing to learn from.
      if (seconds <= 0 || seconds > 0.25) return false;
      seen.push(seconds);
      watched += seconds;
      if (watched < WHILE) return false;
      const middle = seen.sort((a, b) => a - b)[Math.floor(seen.length / 2)] as number;
      seen = [];
      watched = 0;
      const next = DOWN[quality];
      if (middle <= SLOW_FRAME || !next) return false;
      quality = next;
      return true;
    },
    rest() {
      seen = [];
      watched = 0;
    },
  };
}
