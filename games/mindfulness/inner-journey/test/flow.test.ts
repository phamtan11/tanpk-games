import { describe, expect, it } from 'vitest';
import {
  PHASES,
  START,
  canGo,
  canPause,
  go,
  inWorld,
  pause,
  resume,
  type ActivePhase,
  type Flow,
} from '../src/logic/flow.ts';

const ACTIVE = PHASES.filter((phase): phase is ActivePhase => phase !== 'paused');

/** The flow after these steps from the start. */
const after = (...steps: ActivePhase[]): Flow => steps.reduce(go, START);
const title = after('main-menu');
const walking = after('main-menu', 'loading-world', 'exploring');

describe('the phases', () => {
  it('go from the title to the walk, past the loading screen or without it', () => {
    expect(after('main-menu', 'loading-world', 'exploring').phase).toBe('exploring');
    expect(after('main-menu', 'exploring').phase).toBe('exploring');
  });

  it('can always get back to the title', () => {
    for (const phase of ACTIVE) {
      // The shortest way back from each phase the player can be in.
      const seen = new Map<string, Flow>([[title.phase, title]]);
      const queue: Flow[] = [title];
      while (queue.length > 0) {
        const flow = queue.shift()!;
        for (const to of ACTIVE) {
          if (!canGo(flow, to)) continue;
          const next = go(flow, to);
          const key = `${next.phase}/${next.origin}`;
          if (!seen.has(key)) {
            seen.set(key, next);
            queue.push(next);
          }
        }
      }
      for (const start of seen.values()) {
        if (start.phase !== phase) continue;
        expect(reachesTitle(start), `${phase} from ${start.origin}`).toBe(true);
      }
    }
  });

  it('refuse a step that is not in the table, and stay as they were', () => {
    expect(() => go(START, 'exploring')).toThrow('No step from booting to exploring');
    expect(() => go(title, 'chapter-complete')).toThrow(RangeError);
    expect(() => go(walking, 'reflecting')).toThrow(RangeError);
    for (const to of ACTIVE) expect(canGo(pause(walking), to)).toBe(false);
  });

  it('lead from a meditation, by its question, back to where it started', () => {
    const fromTitle = after('main-menu', 'meditating', 'reflecting');
    expect(canGo(fromTitle, 'exploring')).toBe(false);
    expect(go(fromTitle, 'main-menu')).toEqual({ phase: 'main-menu' });

    const fromRiver = go(go(walking, 'meditating'), 'reflecting');
    expect(canGo(fromRiver, 'main-menu')).toBe(false);
    expect(go(fromRiver, 'exploring')).toEqual({ phase: 'exploring' });
  });

  it('lead from a meditation to its question, or straight back to where it started', () => {
    const ways = (flow: Flow) => ACTIVE.filter((to) => canGo(flow, to));
    expect(ways(after('main-menu', 'meditating'))).toEqual(['main-menu', 'reflecting']);
    expect(ways(go(walking, 'meditating'))).toEqual(['exploring', 'reflecting']);
  });
});

/** Whether some way leads from here to the title. */
function reachesTitle(start: Flow): boolean {
  const seen = new Set<string>();
  const queue = [start];
  for (let flow = queue.shift(); flow; flow = queue.shift()) {
    if (flow.phase === 'main-menu') return true;
    const key = `${flow.phase}/${flow.origin}`;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const to of ACTIVE) if (canGo(flow, to)) queue.push(go(flow, to));
  }
  return false;
}

describe('a pause', () => {
  it('comes back to what was on, wherever that was', () => {
    for (const flow of [
      after('main-menu', 'loading-world'),
      walking,
      go(walking, 'interacting'),
      go(walking, 'meditating'),
      go(go(walking, 'meditating'), 'reflecting'),
      after('main-menu', 'meditating'),
      go(walking, 'chapter-complete'),
    ]) {
      const paused = pause(flow);
      expect(paused.phase).toBe('paused');
      expect(paused.before).toBe(flow.phase);
      expect(resume(paused)).toEqual(flow);
    }
  });

  it('is nothing on the title, before the start, or twice', () => {
    expect(pause(title)).toBe(title);
    expect(pause(START)).toBe(START);
    const paused = pause(walking);
    expect(pause(paused)).toBe(paused);
    expect(canPause(paused)).toBe(false);
    expect(resume(walking)).toBe(walking);
  });
});

describe('what needs the 3D world', () => {
  it('is the walk, and a meditation by the river, paused or not', () => {
    for (const flow of [
      walking,
      go(walking, 'interacting'),
      go(walking, 'chapter-complete'),
      go(walking, 'meditating'),
      go(go(walking, 'meditating'), 'reflecting'),
    ]) {
      expect(inWorld(flow), flow.phase).toBe(true);
      expect(inWorld(pause(flow)), `${flow.phase}, paused`).toBe(true);
    }
  });

  it('is not the title, the loading screen, or a meditation from the title', () => {
    for (const flow of [
      START,
      title,
      after('main-menu', 'loading-world'),
      after('main-menu', 'meditating'),
      after('main-menu', 'meditating', 'reflecting'),
    ]) {
      expect(inWorld(flow), flow.phase).toBe(false);
      expect(inWorld(pause(flow)), `${flow.phase}, paused`).toBe(false);
    }
  });
});
