/**
 * The phases of the game, and which one can follow which (docs/inner-journey/technical-spec.md,
 * "Phases"). One phase at a time, and a step that isn't in the table throws, so a screen can't
 * open over another by accident.
 *
 * A phase alone isn't enough in two places, so the flow remembers a little more: where a
 * meditation started, because its question leads back there, and what was on when the game paused.
 */
export const PHASES = [
  'booting',
  'main-menu',
  'loading-world',
  'exploring',
  'interacting',
  'meditating',
  'reflecting',
  'chapter-complete',
  'paused',
] as const;
export type Phase = (typeof PHASES)[number];
export type ActivePhase = Exclude<Phase, 'paused'>;

/** A meditation starts from the title or from the river, and ends where it started. */
export type Origin = 'main-menu' | 'exploring';

export interface Flow {
  readonly phase: Phase;
  /** Set while meditating and reflecting: where it started. */
  readonly origin?: Origin;
  /** Set while paused: the phase to come back to. */
  readonly before?: ActivePhase;
}

const NEXT: Readonly<Record<ActivePhase, readonly ActivePhase[]>> = {
  booting: ['main-menu'],
  'main-menu': ['loading-world', 'exploring', 'meditating'],
  'loading-world': ['exploring', 'main-menu'],
  exploring: ['interacting', 'meditating', 'chapter-complete', 'main-menu'],
  interacting: ['exploring', 'main-menu'],
  // Back to where it started, for someone who only came to look. The session lets nobody do that
  // once it has begun: from then on, the way out is the question.
  meditating: ['reflecting', 'exploring', 'main-menu'],
  reflecting: ['exploring', 'main-menu'],
  'chapter-complete': ['exploring', 'main-menu'],
};

export const START: Flow = { phase: 'booting' };

export function canGo(flow: Flow, to: ActivePhase): boolean {
  if (flow.phase === 'paused' || !NEXT[flow.phase].includes(to)) return false;
  const sitting = flow.phase === 'meditating' || flow.phase === 'reflecting';
  return !sitting || to === 'reflecting' || to === flow.origin;
}

/** The flow after a step. Throws if the table has no such step. */
export function go(flow: Flow, to: ActivePhase): Flow {
  if (!canGo(flow, to)) throw new RangeError(`No step from ${flow.phase} to ${to}`);
  if (to === 'meditating') return { phase: to, origin: flow.phase as Origin };
  if (to === 'reflecting') return { ...flow, phase: to };
  return { phase: to };
}

/** The title has nothing to stop, and a game that's still starting hasn't begun. */
export const canPause = (flow: Flow): boolean =>
  flow.phase !== 'booting' && flow.phase !== 'main-menu' && flow.phase !== 'paused';

/** Pauses whatever is on. Does nothing where there's nothing to pause. */
export function pause(flow: Flow): Flow {
  return canPause(flow) ? { ...flow, phase: 'paused', before: flow.phase as ActivePhase } : flow;
}

/**
 * Whether what's on, or paused, happens in the 3D world, and so can't go on without it. A
 * meditation started from the title can.
 */
export function inWorld({ phase, origin, before = phase as ActivePhase }: Flow): boolean {
  if (before === 'meditating' || before === 'reflecting') return origin === 'exploring';
  return before === 'exploring' || before === 'interacting' || before === 'chapter-complete';
}

/** Back to what was on before the pause. Does nothing if the game isn't paused. */
export function resume(flow: Flow): Flow {
  if (flow.phase !== 'paused' || !flow.before) return flow;
  const { before, origin } = flow;
  return origin ? { phase: before, origin } : { phase: before };
}
