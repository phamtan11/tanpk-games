/**
 * What opens the ways between the islands, and what can be reached when. The land itself is in
 * valley.ts; this is only about what the player has done (docs/inner-journey/game-design.md,
 * "Gates").
 */
import {
  FRAGMENT_IDS,
  GATE_IDS,
  type AreaId,
  type FragmentId,
  type GateId,
} from '../content/ids.ts';
import { WAYS, type WalkedId } from '../content/river.ts';

/** What of the save decides about the gates. */
export interface Progress {
  readonly fragments: readonly { readonly id: FragmentId }[];
  readonly stones: boolean;
  readonly light: boolean;
  readonly visited: readonly AreaId[];
}

/** The fragments that thin the mist: two of them are enough. */
export const MIST_FRAGMENTS = 2;

/** On which island each thing is found or done. */
export const FOUND_ON: Readonly<Record<FragmentId | 'stones' | 'light', WalkedId>> = {
  boat: 'shore',
  letter: 'path',
  key: 'path',
  watch: 'islet',
  cup: 'falls',
  stones: 'river',
  light: 'islet',
};

/** What each gate asks for. */
const ASKS: Readonly<Record<GateId, (progress: Progress) => boolean>> = {
  stones: ({ fragments }) => fragments.some(({ id }) => id === 'boat'),
  mist: ({ fragments }) => fragments.length >= MIST_FRAGMENTS,
  bridge: ({ stones }) => stones,
  arch: ({ light }) => light,
};

/** The islands that lie past each gate. Having been on one, the way there is open. */
const BEYOND: Readonly<Record<GateId, readonly WalkedId[]>> = {
  stones: ['path', 'river', 'islet', 'falls'],
  mist: ['river', 'islet', 'falls'],
  bridge: ['islet'],
  arch: ['falls'],
};

/**
 * The gates that are open. Nobody is ever behind a closed one, whatever an edited save says: a
 * thing that's been found, or an area that's been visited, opens the ways that lead there.
 */
export function openGates(progress: Progress): GateId[] {
  const been = new Set<WalkedId>(progress.visited);
  for (const { id } of progress.fragments) been.add(FOUND_ON[id]);
  if (progress.light) been.add(FOUND_ON.light);
  return GATE_IDS.filter(
    (gate) => ASKS[gate](progress) || BEYOND[gate].some((island) => been.has(island)),
  );
}

/** How thin the mist on the stairs is: 0 before anything is found, 1 when it's gone. */
export const mistLifted = (progress: Progress): number =>
  openGates(progress).includes('mist')
    ? 1
    : Math.min(1, progress.fragments.length / MIST_FRAGMENTS);

/** Every island that can be walked to, with the gates as they are. */
export function within(gates: readonly GateId[]): Set<WalkedId> {
  const reached = new Set<WalkedId>(['shore']);
  for (const gate of GATE_IDS) {
    const { from, to } = WAYS[gate];
    if (to && gates.includes(gate) && reached.has(from)) reached.add(to);
  }
  return reached;
}

/** Plays on from here, doing all there is to do in reach until nothing new opens. */
export function playedOut(progress: Progress): Progress {
  let now = progress;
  for (;;) {
    const reached = within(openGates(now));
    const next: Progress = {
      visited: [...reached].filter((id) => id !== 'islet'),
      fragments: FRAGMENT_IDS.filter(
        (id) => reached.has(FOUND_ON[id]) || now.fragments.some((one) => one.id === id),
      ).map((id) => ({ id })),
      stones: now.stones || reached.has(FOUND_ON.stones),
      light: now.light || reached.has(FOUND_ON.light),
    };
    const done = ({ visited, fragments, stones, light }: Progress) =>
      visited.length + fragments.length + Number(stones) + Number(light);
    if (done(next) === done(now)) return next;
    now = next;
  }
}
