/**
 * The frame loop: one for the world's picture, and one for the clock of a meditation, which runs
 * without a world too. It hands out the time that passed since the last frame, and stops
 * completely when the game is paused: no frames, so no work and no heat.
 */

/** In the world a frame never counts for more, so a slow one can't make anything jump. */
export const MAX_STEP = 1 / 20;

export interface Loop {
  start(): void;
  stop(): void;
  readonly running: boolean;
}

export interface FrameSource {
  request(callback: (now: number) => void): number;
  cancel(id: number): void;
}

const browserFrames: FrameSource = {
  request: (callback) => requestAnimationFrame(callback),
  cancel: (id) => cancelAnimationFrame(id),
};

/** `step` gets the seconds since the last frame, and never more than `most`. */
export function createLoop(
  step: (delta: number) => void,
  frames: FrameSource = browserFrames,
  most = MAX_STEP,
): Loop {
  let id: number | undefined;
  let last: number | undefined;

  const frame = (now: number) => {
    // Asked for first, so that `step` can stop the loop.
    id = frames.request(frame);
    // The first frame after a start has nothing to measure from: a pause never counts as time.
    const delta = last === undefined ? 0 : Math.min(most, Math.max(0, (now - last) / 1000));
    last = now;
    step(delta);
  };

  return {
    get running() {
      return id !== undefined;
    },
    start() {
      if (id !== undefined) return;
      last = undefined;
      id = frames.request(frame);
    },
    stop() {
      if (id === undefined) return;
      frames.cancel(id);
      id = undefined;
    },
  };
}
