/**
 * What Kingdom Advisor saves (storageVersion 1): the reign in progress as its seed and actions,
 * and the titles earned across reigns. Restoring replays the actions, so a save made before a
 * content change is checked against the current events.
 */
import { isRecord } from '@tanpk-games/platform';
import { TITLES } from '../content/index.ts';
import { NEIGHBOUR_IDS, type NeighbourId, type TitleId } from '../content/types.ts';
import { replay, type Action, type ReignState } from './reign.ts';
import { ARMY_LEVELS, TAXES, type Policy } from './season.ts';
import { title } from './summary.ts';

export interface SavedReign {
  readonly seed: number;
  readonly log: readonly Action[];
}

export interface SaveData {
  readonly reign?: SavedReign;
  /** Titles earned in any finished reign, in the order of TITLES. */
  readonly titles: readonly TitleId[];
}

export const emptySave = (): SaveData => ({ titles: [] });

const TITLE_IDS = TITLES.map((t) => t.id);

function parsePolicy(value: unknown): Policy | undefined {
  if (!isRecord(value) || !isRecord(value.trade)) return undefined;
  const tax = TAXES.find((t) => t === value.tax);
  const army = ARMY_LEVELS.find((a) => a === value.army);
  const { trade } = value;
  if (!tax || !army || !NEIGHBOUR_IDS.every((id) => typeof trade[id] === 'boolean'))
    return undefined;
  return {
    tax,
    army,
    trade: Object.fromEntries(NEIGHBOUR_IDS.map((id) => [id, trade[id]])) as Record<
      NeighbourId,
      boolean
    >,
  };
}

function parseAction(value: unknown): Action | undefined {
  if (!isRecord(value)) return undefined;
  if (value.type === 'next') return { type: 'next' };
  if (value.type === 'decide' && typeof value.option === 'string')
    return { type: 'decide', option: value.option };
  const policy = value.type === 'end' ? parsePolicy(value.policy) : undefined;
  return policy ? { type: 'end', policy } : undefined;
}

function parseReign(value: unknown): SavedReign | undefined {
  if (!isRecord(value) || !Array.isArray(value.log)) return undefined;
  const { seed } = value;
  if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0) return undefined;
  const log = value.log.map(parseAction);
  if (log.some((action) => action === undefined)) return undefined;
  const reign = { seed, log: log as Action[] };
  return restore(reign) ? reign : undefined;
}

/** Reads saved data, keeping what is valid. A reign that no longer replays is dropped. */
export function parseSave(value: unknown): SaveData {
  if (!isRecord(value)) return emptySave();
  const found = Array.isArray(value.titles) ? value.titles : [];
  const titles = TITLE_IDS.filter((id) => found.includes(id));
  const reign = parseReign(value.reign);
  return reign ? { reign, titles } : { titles };
}

/** The saved reign's state, or undefined if its actions no longer fit the events. */
export function restore(reign: SavedReign): ReignState | undefined {
  try {
    return replay(reign.seed, reign.log);
  } catch {
    return undefined;
  }
}

/** The save with this reign in it. A finished reign adds its title to the titles earned. */
export function withReign(save: SaveData, state: ReignState): SaveData {
  const reign: SavedReign = { seed: state.seed, log: state.log };
  const earned = state.phase === 'ended' ? title(state).id : undefined;
  const titles = TITLE_IDS.filter((id) => save.titles.includes(id) || id === earned);
  return { reign, titles };
}

/** The save without a reign in progress, for starting a new one. */
export function withoutReign(save: SaveData): SaveData {
  return { titles: save.titles };
}
