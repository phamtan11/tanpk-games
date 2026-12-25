import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { startOrbit } from '../src/logic/orbit.ts';
import { createShots, type Shot } from '../src/world/shots.ts';

const setUp = (still = false) => {
  const style = { opacity: '', transition: '' };
  const canvas = { style, clientWidth: 1440, clientHeight: 900 } as unknown as HTMLCanvasElement;
  const onDark = vi.fn<(shot: Shot) => void>();
  // The Wanderer is far from the title's view, and the seat is right beside them.
  const orbit = startOrbit({ x: -14, y: 0, z: -87 }, 0);
  const seat = { from: new Vector3(-14, 2, -83), to: new Vector3(-14, 1, -90) };
  const shots = createShots({
    camera: new PerspectiveCamera(50, 1.6),
    canvas,
    ground: () => 0,
    still: () => still,
    rest: () => seat,
    beside: () => false,
    onDark,
  });
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * 60; i += 1) shots.update(1 / 60, orbit);
  };
  /** How much of the picture shows: 1 is all of it. */
  const shows = () => (style.opacity === '' ? 1 : Number(style.opacity));
  run(0.1);
  return { shots, run, shows, onDark };
};

describe('from one view to the next', () => {
  it('fades to one far away, and shows all of the picture again', () => {
    const { shots, run, shows, onDark } = setUp();
    shots.go('walk');
    run(0.4);
    expect(shows()).toBeLessThan(0.2);
    run(1);
    expect(shows()).toBe(1);
    expect(shots.settled).toBe(true);
    expect(onDark.mock.calls).toEqual([['walk']]);
  });

  it('glides to one nearby, and never fades', () => {
    const { shots, run, shows } = setUp();
    shots.go('walk');
    run(2);
    shots.go('breathing');
    for (let i = 0; i < 20; i += 1) {
      run(0.1);
      expect(shows()).toBe(1);
    }
    expect(shots.settled).toBe(true);
  });

  // Someone who sits down at once would have meditated behind half a fade.
  it.each([0.1, 0.3, 0.5, 0.8, 1])('is whole again when another comes %f s into a fade', (when) => {
    const { shots, run, shows, onDark } = setUp();
    shots.go('walk');
    run(when);
    const before = shows();
    shots.go('breathing');
    run(1 / 60);
    // It goes on from where it is, without a flash.
    expect(Math.abs(shows() - before)).toBeLessThan(0.1);
    run(1.5);
    expect(shows()).toBe(1);
    expect(shots.shot).toBe('breathing');
    expect(shots.settled).toBe(true);
    expect(onDark.mock.calls.at(-1)).toEqual(['breathing']);
  });

  it('shows the whole picture when it goes somewhere at once', () => {
    const { shots, run, shows } = setUp(true);
    shots.go('walk');
    run(0.3);
    shots.go('breathing', true);
    run(1 / 60);
    expect(shows()).toBe(1);
  });
});
