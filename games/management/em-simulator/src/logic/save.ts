/**
 * What the Simulator saves (storageVersion 1): the run in progress as its seed, mode and
 * actions, and the endings found across runs. Restoring replays the actions, so a save made
 * before a content change is checked against the current scenes.
 */
import { isRecord } from '@tanpk-games/platform';
import { ENDINGS } from '../content/index.ts';
import type { EndingId } from '../content/types.ts';
import { FOCUS_IDS, MODES, replay, type Action, type Mode, type RunState } from './run.ts';

export interface SavedRun {
  readonly seed: number;
  readonly mode: Mode;
  readonly log: readonly Action[];
}

export interface SaveData {
  readonly run?: SavedRun;
  /** Endings reached in any run, in the order of ENDINGS. */
  readonly endings: readonly EndingId[];
}

export const emptySave = (): SaveData => ({ endings: [] });

const ENDING_IDS = ENDINGS.map((ending) => ending.id);

function parseAction(value: unknown): Action | undefined {
  if (!isRecord(value)) return undefined;
  if (value.type === 'next') return { type: 'next' };
  if (value.type === 'choose' && typeof value.choice === 'string') {
    return { type: 'choose', choice: value.choice };
  }
  const focus = FOCUS_IDS.find((id) => id === value.focus);
  if (value.type === 'focus' && focus) return { type: 'focus', focus };
  return undefined;
}

function parseRun(value: unknown): SavedRun | undefined {
  if (!isRecord(value) || !Array.isArray(value.log)) return undefined;
  const { seed } = value;
  const mode = MODES.find((m) => m === value.mode);
  if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || !mode) return undefined;
  const log = value.log.map(parseAction);
  if (log.some((action) => action === undefined)) return undefined;
  const run = { seed, mode, log: log as Action[] };
  return restore(run) ? run : undefined;
}

/** Reads saved data, keeping what is valid. A run that no longer replays is dropped. */
export function parseSave(value: unknown): SaveData {
  if (!isRecord(value)) return emptySave();
  const found = Array.isArray(value.endings) ? value.endings : [];
  const endings = ENDING_IDS.filter((id) => found.includes(id));
  const run = parseRun(value.run);
  return run ? { run, endings } : { endings };
}

/** The saved run's state, or undefined if its actions no longer fit the scenes. */
export function restore(run: SavedRun): RunState | undefined {
  try {
    return replay(run.seed, run.mode, run.log);
  } catch {
    return undefined;
  }
}

/** The save with this run in it. A finished run adds its ending to the endings found. */
export function withRun(save: SaveData, state: RunState): SaveData {
  const run: SavedRun = { seed: state.seed, mode: state.mode, log: state.log };
  const ending = state.ending;
  const endings = ENDING_IDS.filter((id) => save.endings.includes(id) || id === ending);
  return { run, endings };
}

/** The save without a run in progress, for starting a new one. */
export function withoutRun(save: SaveData): SaveData {
  return { endings: save.endings };
}
