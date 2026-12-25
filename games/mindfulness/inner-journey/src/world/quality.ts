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
  /** How much more of it is drawn close to the camera, where a few wide blades look like leaves. */
  readonly lawn: number;
  /** How many of the flowers, ferns and pebbles there are, 0 to 1. */
  readonly small: number;
  /** From how many metres on a tree is drawn with fewer corners. */
  readonly trees: number;
  /** Specks of dust in the sun. */
  readonly motes: number;
  /** The sun breaks into sparks on the water. */
  readonly sparkles: boolean;
}

export const LEVELS: Readonly<Record<Quality, Level>> = {
  low: {
    pixelRatio: 1,
    pixels: 2,
    shadows: 0,
    grass: 0.13,
    lawn: 0.19,
    small: 0.5,
    trees: 17,
    motes: 60,
    sparkles: false,
  },
  medium: {
    pixelRatio: 1.25,
    pixels: 2.6,
    shadows: 1024,
    grass: 0.35,
    lawn: 0.1,
    small: 1,
    trees: 24,
    motes: 200,
    sparkles: false,
  },
  high: {
    pixelRatio: 1.5,
    pixels: 3.8,
    shadows: 2048,
    grass: 0.65,
    lawn: 0,
    small: 1,
    trees: 30,
    motes: 400,
    sparkles: true,
  },
};

/** How many pixels are drawn for each CSS pixel of a canvas this large. */
export const pixelRatio = (level: Level, width: number, height: number, device: number): number =>
  Math.min(
    device,
    level.pixelRatio,
    Math.max(0.6, Math.sqrt((level.pixels * 1e6) / (width * height))),
  );

/** Where Auto starts. It steps down from there if it has to. */
export const startQuality = ({ phone = false, software = false }): Quality =>
  software ? 'low' : phone ? 'medium' : 'high';

/**
 * What draws the pictures. Chrome and Safari answer "WebKit WebGL" and keep the real name behind an
 * extension. Firefox gives the name at once, and warns whoever asks for the extension.
 */
export function rendererOf(context: WebGL2RenderingContext): string {
  const name = String(context.getParameter(context.RENDERER));
  const more = name === 'WebKit WebGL' && context.getExtension('WEBGL_debug_renderer_info');
  return more ? String(context.getParameter(more.UNMASKED_RENDERER_WEBGL)) : name;
}

/** No graphics chip: the processor draws every pixel, as on some virtual machines. */
export const isSoftware = (renderer: string): boolean =>
  /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);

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
/** How many frames it listens for with nothing drawn. The first ones may still wait for the GPU. */
const LISTEN = 9;
const SETTLE = 3;

const middle = (frames: number[]) =>
  frames.sort((a, b) => a - b)[Math.floor(frames.length / 2)] as number;

export interface Governor {
  readonly quality: Quality;
  /** Nothing should be drawn now: it's finding out how often the browser asks at all. */
  readonly listening: boolean;
  /** Takes the time of one frame. Returns true when the level has just gone down. */
  frame(seconds: number): boolean;
  /** Forgets what it has seen: after a pause, or when the picture has changed. */
  rest(): void;
}

/**
 * Auto: it watches how long the frames take and steps down when this computer can't keep up. It
 * never steps up again, or the picture would keep changing.
 *
 * Slow frames don't always mean a slow computer: a phone that saves its battery asks for thirty
 * a second whatever is drawn, and a plainer picture wouldn't change that. So before it steps
 * down, it lets a few frames go by with nothing drawn, and hears the browser's own beat.
 */
export function createGovernor(start: Quality): Governor {
  let quality = start;
  let seen: number[] = [];
  let watched = 0;
  /** The slowest a frame may be here. */
  let limit = SLOW_FRAME;
  /** How slow they were when it started to listen. */
  let slow: number | undefined;
  const rest = () => {
    seen = [];
    watched = 0;
    slow = undefined;
  };
  return {
    get quality() {
      return quality;
    },
    get listening() {
      return slow !== undefined;
    },
    frame(seconds) {
      // The first frame after a start: nothing to learn from.
      if (seconds <= 0) return false;
      const next = DOWN[quality];
      if (!next) return false;
      seen.push(seconds);
      watched += seconds;
      if (slow !== undefined) {
        if (seen.length < LISTEN) return false;
        const was = slow;
        limit = Math.max(SLOW_FRAME, 1.25 * middle(seen.slice(SETTLE)));
        rest();
        if (was <= limit) return false;
        quality = next;
        return true;
      }
      if (watched < WHILE) return false;
      const usual = middle(seen);
      rest();
      if (usual > limit) slow = usual;
      return false;
    },
    rest,
  };
}
