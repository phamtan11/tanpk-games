/**
 * The player's shelf: one summary per game, key `tanpk-play:shelf`, as `{ v: 1, games }`.
 * The /shelf/ page reads it. Games update it only through `GameContext.report`.
 */
import { isLanguage } from './settings.ts';
import { KEY_PREFIX, isRecord, readJson, writeJson, type KeyValueStore } from './store.ts';
import type { GameResult, ShelfEntry } from './types.ts';

export const SHELF_KEY = `${KEY_PREFIX}shelf`;
const SHELF_VERSION = 1;

export type Shelf = Record<string, ShelfEntry>;

function validEntry(value: unknown): ShelfEntry | undefined {
  if (!isRecord(value) || typeof value.lastPlayed !== 'string') return undefined;
  if (Number.isNaN(Date.parse(value.lastPlayed))) return undefined;
  const entry: ShelfEntry = {
    lastPlayed: value.lastPlayed,
    completions:
      Number.isInteger(value.completions) && (value.completions as number) >= 0
        ? (value.completions as number)
        : 0,
  };
  if (typeof value.best === 'number' && Number.isFinite(value.best)) entry.best = value.best;
  if (typeof value.lastResult === 'string') {
    entry.lastResult = value.lastResult;
    if (isLanguage(value.lastResultLanguage)) entry.lastResultLanguage = value.lastResultLanguage;
  }
  return entry;
}

/** Every valid entry. Invalid entries are dropped rather than breaking the page. */
export function readShelf(store: KeyValueStore): Shelf {
  const saved = readJson(store, SHELF_KEY);
  if (!isRecord(saved) || saved.v !== SHELF_VERSION || !isRecord(saved.games)) return {};
  const shelf: Shelf = {};
  for (const [id, value] of Object.entries(saved.games)) {
    const entry = validEntry(value);
    if (entry) shelf[id] = entry;
  }
  return shelf;
}

function update(
  store: KeyValueStore,
  id: string,
  change: (entry: ShelfEntry | undefined) => ShelfEntry,
) {
  const shelf = readShelf(store);
  shelf[id] = change(shelf[id]);
  writeJson(store, SHELF_KEY, { v: SHELF_VERSION, games: shelf });
  return shelf[id];
}

/** The player opened the game: it moves to the top of the shelf. */
export function recordPlayed(store: KeyValueStore, id: string, now = new Date()): ShelfEntry {
  return update(store, id, (entry) => ({
    completions: 0,
    ...entry,
    lastPlayed: now.toISOString(),
  }));
}

export function recordResult(
  store: KeyValueStore,
  id: string,
  result: GameResult,
  now = new Date(),
): ShelfEntry {
  return update(store, id, (entry) => {
    const next: ShelfEntry = {
      ...entry,
      lastPlayed: now.toISOString(),
      completions: (entry?.completions ?? 0) + (result.completed ? 1 : 0),
      lastResult: result.summary,
    };
    // The line before may have been in the other language.
    delete next.lastResultLanguage;
    if (result.language) next.lastResultLanguage = result.language;
    if (typeof result.score === 'number' && Number.isFinite(result.score)) {
      next.best = Math.max(result.score, entry?.best ?? -Infinity);
    }
    return next;
  });
}
