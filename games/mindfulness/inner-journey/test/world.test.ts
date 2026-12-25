import { describe, expect, it, vi } from 'vitest';
import { MAX_STEP, createLoop, type FrameSource } from '../src/world/loop.ts';
import { LEVELS, createGovernor, pixelRatio, resolveQuality } from '../src/world/quality.ts';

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
    expect(resolveQuality('auto', false)).toBe('high');
    expect(resolveQuality('auto', true)).toBe('medium');
    expect(resolveQuality('low', false)).toBe('low');
    expect(resolveQuality('high', true)).toBe('high');
  });

  it('draws less at every step down', () => {
    const [low, medium, high] = [LEVELS.low, LEVELS.medium, LEVELS.high];
    for (const [less, more] of [
      [low, medium],
      [medium, high],
    ] as const) {
      expect(less.pixelRatio).toBeLessThan(more.pixelRatio);
      expect(less.shadows).toBeLessThan(more.shadows);
      expect(less.grass).toBeLessThan(more.grass);
      expect(less.motes).toBeLessThan(more.motes);
    }
  });
});

describe('the pixels drawn', () => {
  it('are never more than the screen has', () => {
    expect(pixelRatio(LEVELS.high, 1440, 900, 1)).toBe(1);
    expect(pixelRatio(LEVELS.high, 390, 700, 3)).toBe(LEVELS.high.pixelRatio);
  });

  it('stay within the level’s number on a very large window', () => {
    for (const level of Object.values(LEVELS)) {
      const ratio = pixelRatio(level, 2560, 1440, 2);
      expect(2560 * 1440 * ratio * ratio).toBeLessThanOrEqual(level.pixels * 1e6 + 1);
    }
  });
});

describe('Auto', () => {
  /** Frames of one length, for a number of seconds. Returns how often the level went down. */
  const run = (auto: ReturnType<typeof createGovernor>, frame: number, seconds: number) => {
    let steps = 0;
    for (let i = 0; i < seconds / frame; i += 1) if (auto.frame(frame)) steps += 1;
    return steps;
  };

  it('stays where it is while the frames come on time', () => {
    const auto = createGovernor('high');
    expect(run(auto, 1 / 60, 20)).toBe(0);
    expect(auto.quality).toBe('high');
  });

  it('steps down once for every two seconds that are too slow, and stops at Low', () => {
    const auto = createGovernor('high');
    expect(run(auto, 0.034, 2.1)).toBe(1);
    expect(auto.quality).toBe('medium');
    expect(run(auto, 0.034, 2.1)).toBe(1);
    expect(auto.quality).toBe('low');
    expect(run(auto, 0.034, 10)).toBe(0);
    expect(auto.quality).toBe('low');
  });

  it('forgives a few slow frames among many good ones', () => {
    const auto = createGovernor('high');
    for (let i = 0; i < 600; i += 1) auto.frame(i % 5 === 0 ? 0.05 : 1 / 60);
    expect(auto.quality).toBe('high');
  });

  it('never steps up again', () => {
    const auto = createGovernor('high');
    run(auto, 0.034, 2.1);
    run(auto, 1 / 120, 30);
    expect(auto.quality).toBe('medium');
  });

  it('learns nothing from a pause, or from a tab that was away', () => {
    const auto = createGovernor('high');
    run(auto, 0.034, 1.8);
    auto.rest();
    expect(run(auto, 0.034, 1.8)).toBe(0);
    for (let i = 0; i < 20; i += 1) expect(auto.frame(3)).toBe(false);
    expect(auto.frame(0)).toBe(false);
    expect(auto.quality).toBe('high');
  });
});
