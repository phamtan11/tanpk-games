/**
 * The clock of both meditations. It holds no timer: it's told how much time has passed while the
 * player was sitting there, so a pause, a hidden tab or a sleeping laptop never counts. Only the
 * clock itself can complete a session. Ending it early is as good a way out, and is kept as what
 * it is (docs/inner-journey/game-design.md, "Meditation").
 *
 * The ending has the same clock: someone sits by the water, and time goes by. It isn't a
 * meditation, so nothing of it is written down.
 */
import type { SessionKind } from '../content/ids.ts';
import type { Sitting } from './save.ts';

export type MeditationKind = Exclude<SessionKind, 'walk'>;
export type SittingKind = MeditationKind | 'ending';
export type MeditationState = 'ready' | 'active' | 'paused' | 'completed' | 'ended';

export interface Meditation {
  readonly kind: SittingKind;
  /** How long it's meant to take, in seconds. */
  readonly target: number;
  /** How long it has been going on. */
  readonly active: number;
  readonly state: MeditationState;
}

/** No single step counts for more, in seconds: after one that long, nobody was there. */
export const LONGEST = 0.25;

export const ready = (kind: SittingKind, target: number): Meditation => ({
  kind,
  target,
  active: 0,
  state: 'ready',
});

export const start = (one: Meditation): Meditation =>
  one.state === 'ready' ? { ...one, state: 'active' } : one;

export const hold = (one: Meditation): Meditation =>
  one.state === 'active' ? { ...one, state: 'paused' } : one;

export const carryOn = (one: Meditation): Meditation =>
  one.state === 'paused' ? { ...one, state: 'active' } : one;

/** Some time goes by. */
export function pass(one: Meditation, seconds: number): Meditation {
  if (one.state !== 'active' || !(seconds > 0)) return one;
  const active = one.active + Math.min(seconds, LONGEST);
  return active < one.target
    ? { ...one, active }
    : { ...one, active: one.target, state: 'completed' };
}

/** Before it has begun, there's a way out without a question, and nothing is written down. */
export const canLeave = ({ state }: Meditation): boolean => state === 'ready';

/** The player has had enough. */
export const end = (one: Meditation): Meditation =>
  one.state === 'active' || one.state === 'paused' ? { ...one, state: 'ended' } : one;

export const isOver = ({ state }: Meditation): boolean =>
  state === 'completed' || state === 'ended';

/**
 * How it's written down. One that's still going on counts as ended early: that's what it is, if
 * nobody ever comes back to it. One that never started leaves nothing behind.
 */
export function recordOf(one: Meditation, now = new Date()): Sitting | undefined {
  if (one.state === 'ready' || one.kind === 'ending') return undefined;
  return {
    kind: one.kind,
    on: now.toISOString(),
    seconds: Math.floor(one.active),
    completed: one.state === 'completed',
  };
}

/** The time that's left, as "1:05". It never says 0:00 while there's some. */
export function timeLeft({ target, active }: Meditation): string {
  const left = Math.ceil(target - active);
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}
