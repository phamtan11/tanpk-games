import { describe, expect, it, vi } from 'vitest';
import { MAX_STEP, createLoop, type FrameSource } from '../src/world/loop.ts';
import {
  LEVELS,
  createGovernor,
  isSoftware,
  pixelRatio,
  startQuality,
} from '../src/world/quality.ts';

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
  it('starts lower on a phone, and at Low without a graphics chip', () => {
    expect(startQuality({})).toBe('high');
    expect(startQuality({ phone: true })).toBe('medium');
    expect(startQuality({ phone: true, software: true })).toBe('low');
    expect(
      isSoftware(
        'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0)), SwiftShader driver)',
      ),
    ).toBe(true);
    expect(isSoftware('ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)')).toBe(
      false,
    );
    expect(isSoftware('Apple GPU')).toBe(false);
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
  /**
   * So many seconds in front of a computer that takes `needs` for a frame, in a browser that asks
   * for one every `beat`. Returns how often the level went down.
   */
  const run = (
    auto: ReturnType<typeof createGovernor>,
    needs: number | (() => number),
    seconds: number,
    beat = 1 / 60,
  ) => {
    let steps = 0;
    let time = 0;
    let before = 0;
    while (time < seconds) {
      const frame = Math.max(beat, before);
      time += frame;
      if (auto.frame(frame)) steps += 1;
      before = auto.listening ? 0 : typeof needs === 'number' ? needs : needs();
    }
    return steps;
  };

  it('stays where it is while the frames come on time', () => {
    const auto = createGovernor('high');
    expect(run(auto, 0.01, 20)).toBe(0);
    expect(auto.quality).toBe('high');
  });

  it('steps down once for every two seconds that are too slow, and stops at Low', () => {
    const auto = createGovernor('high');
    expect(run(auto, 0.034, 2.5)).toBe(1);
    expect(auto.quality).toBe('medium');
    expect(run(auto, 0.034, 2.5)).toBe(1);
    expect(auto.quality).toBe('low');
    expect(run(auto, 0.034, 10)).toBe(0);
    expect(auto.quality).toBe('low');
    expect(auto.listening).toBe(false);
  });

  it('keeps the picture when it’s the browser that wants fewer frames', () => {
    // A phone that saves its battery: thirty a second, whatever is drawn.
    const auto = createGovernor('medium');
    expect(run(auto, 0.012, 20, 1 / 30)).toBe(0);
    expect(auto.quality).toBe('medium');
    // It still steps down when the picture is slower than that.
    expect(run(auto, 0.05, 5, 1 / 30)).toBe(1);
    expect(auto.quality).toBe('low');
  });

  it('draws nothing for a moment only, and only when frames are slow', () => {
    const auto = createGovernor('high');
    let held = 0;
    for (let i = 0; i < 600; i += 1) {
      auto.frame(1 / 30);
      if (auto.listening) held += 1;
    }
    expect(held).toBe(9);
    const good = createGovernor('high');
    for (let i = 0; i < 600; i += 1) {
      good.frame(1 / 60);
      expect(good.listening).toBe(false);
    }
  });

  it('forgives a few slow frames among many good ones', () => {
    const auto = createGovernor('high');
    let i = 0;
    run(auto, () => ((i += 1) % 5 === 0 ? 0.05 : 0.01), 20);
    expect(auto.quality).toBe('high');
  });

  it('never steps up again', () => {
    const auto = createGovernor('high');
    run(auto, 0.034, 2.5);
    run(auto, 0.005, 30, 1 / 120);
    expect(auto.quality).toBe('medium');
  });

  it('learns nothing from a pause', () => {
    const auto = createGovernor('high');
    run(auto, 0.034, 1.8);
    auto.rest();
    expect(run(auto, 0.034, 1.8)).toBe(0);
    // Not even from one that comes while it listens.
    run(auto, 0.034, 0.3);
    expect(auto.listening).toBe(true);
    auto.rest();
    expect(auto.listening).toBe(false);
    expect(auto.frame(0)).toBe(false);
    expect(auto.quality).toBe('high');
  });
});
