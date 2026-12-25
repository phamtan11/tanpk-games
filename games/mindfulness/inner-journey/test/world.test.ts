import { describe, expect, it, vi } from 'vitest';
import { MAX_STEP, createLoop, type FrameSource } from '../src/world/loop.ts';
import { PIXEL_RATIO, resolveQuality } from '../src/world/quality.ts';

/** Frames that come when the test says so. */
function handCranked() {
  let next = 1;
  const waiting = new Map<number, (now: number) => void>();
  const frames: FrameSource = {
    request(callback) {
      waiting.set(next, callback);
      next += 1;
      return next - 1;
    },
    cancel: (id) => void waiting.delete(id),
  };
  return {
    frames,
    waiting: () => waiting.size,
    at(now: number) {
      const due = [...waiting.values()];
      waiting.clear();
      for (const callback of due) callback(now);
    },
  };
}

describe('the frame loop', () => {
  it('hands out the time since the last frame, never more than a step', () => {
    const { frames, at } = handCranked();
    const step = vi.fn();
    createLoop(step, frames).start();
    at(1000);
    at(1016);
    at(1032.5);
    at(9000);
    expect(step.mock.calls.map(([delta]) => delta as number)).toEqual([
      0,
      0.016,
      expect.closeTo(0.0165) as number,
      MAX_STEP,
    ]);
  });

  it('never counts a pause as time, and asks for no frame during one', () => {
    const { frames, at, waiting } = handCranked();
    const step = vi.fn();
    const loop = createLoop(step, frames);
    expect(loop.running).toBe(false);
    loop.start();
    loop.start();
    expect(waiting()).toBe(1);
    at(0);
    loop.stop();
    loop.stop();
    expect(loop.running).toBe(false);
    expect(waiting()).toBe(0);
    loop.start();
    at(60_000);
    at(60_010);
    expect(step.mock.calls.map(([delta]) => delta as number)).toEqual([0, 0, 0.01]);
  });

  it('can be stopped from inside a frame', () => {
    const { frames, at, waiting } = handCranked();
    const loop = createLoop(() => loop.stop(), frames);
    loop.start();
    at(0);
    expect(waiting()).toBe(0);
    expect(loop.running).toBe(false);
  });

  it('ignores a clock that goes backwards', () => {
    const { frames, at } = handCranked();
    const step = vi.fn();
    createLoop(step, frames).start();
    at(100);
    at(40);
    expect(step).toHaveBeenLastCalledWith(0);
  });
});

describe('the graphics level', () => {
  it('follows the player’s choice, and starts lower on a phone', () => {
    expect(resolveQuality('auto', false)).toBe('medium');
    expect(resolveQuality('auto', true)).toBe('low');
    expect(resolveQuality('high', true)).toBe('high');
    expect(PIXEL_RATIO.low).toBeLessThan(PIXEL_RATIO.high);
  });
});
