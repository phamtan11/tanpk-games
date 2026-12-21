/**
 * Moving progress to another browser or device without an account (docs/technical-architecture.md
 * §4, "Storage"): every `tanpk-play:*` key goes into a JSON file the player keeps, and comes back
 * from one. A file that comes back is untrusted: its keys are checked here, and each value is
 * checked by whatever reads it, as any saved data is (games check their data, the shelf its entries).
 */
import { SHELF_KEY } from './shelf.ts';
import { gameKey } from './storage.ts';
import { KEY_PREFIX, isRecord, type KeyValueStore } from './store.ts';

export const BACKUP_FORMAT = 'tanpk-play-progress';
export const BACKUP_VERSION = 1;
/** 1 MB: far more than real progress (a few KB a game), and small enough to read at once. */
export const MAX_BACKUP_SIZE = 1_000_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly v: number;
  /** When it was exported, as an ISO date and time. */
  readonly exportedAt: string;
  /** Every saved key, with its value as JSON. */
  readonly keys: Readonly<Record<string, unknown>>;
}

/** The prefix, then lower-case words joined by ":" or "-", as in `tanpk-play:game:em-simulator`. */
const PROGRESS_KEY = new RegExp(`^${KEY_PREFIX}[a-z0-9]+(?:[:-][a-z0-9]+)*$`);

/**
 * A key that holds progress or settings. Copies of unreadable data (`<key>:corrupt`, kept for a
 * human to look at) are not progress, so they stay where they are.
 */
export const isProgressKey = (key: string) => PROGRESS_KEY.test(key) && !key.endsWith(':corrupt');

/** This browser's progress and settings, as a backup. Values that aren't valid JSON are left out. */
export function createBackup(store: KeyValueStore, now = new Date()): Backup {
  const keys: Record<string, unknown> = {};
  for (const key of store.keys(KEY_PREFIX)) {
    const raw = isProgressKey(key) ? store.get(key) : null;
    if (raw === null) continue;
    try {
      keys[key] = JSON.parse(raw) as unknown;
    } catch {
      // Unreadable: the game would reset it on load anyway.
    }
  }
  return { format: BACKUP_FORMAT, v: BACKUP_VERSION, exportedAt: now.toISOString(), keys };
}

/** Whether the backup has anything worth keeping. */
export const hasProgress = (backup: Backup) => Object.keys(backup.keys).length > 0;

/** The ids of the games a backup has progress for, from saved game data and from the shelf. */
export function backupGames(backup: Backup): string[] {
  const ids = new Set<string>();
  const games = gameKey('');
  for (const key of Object.keys(backup.keys)) {
    if (key.startsWith(games)) ids.add(key.slice(games.length));
  }
  const shelf = backup.keys[SHELF_KEY];
  if (isRecord(shelf) && isRecord(shelf.games)) {
    for (const id of Object.keys(shelf.games)) ids.add(id);
  }
  return [...ids].sort();
}

/** "tanpk-play-progress-2026-12-22.json", with the player's local date. */
export function backupFileName(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `${BACKUP_FORMAT}-${date}.json`;
}

/** Why a file can't be imported. */
export type BackupProblem =
  /** Over MAX_BACKUP_SIZE. */
  | 'too-big'
  /** Not JSON, or JSON that isn't a TANPK Play progress file. */
  | 'not-a-backup'
  /** From a newer version of the site, with a format this one doesn't know. */
  | 'too-new'
  /** A progress file with no progress in it. */
  | 'empty';

export type ParsedBackup =
  | { readonly ok: true; readonly backup: Backup }
  | { readonly ok: false; readonly problem: BackupProblem };

/** Reads a file the player picked. Keys that aren't progress keys are dropped. Never throws. */
export function parseBackup(text: string): ParsedBackup {
  if (text.length > MAX_BACKUP_SIZE) return { ok: false, problem: 'too-big' };
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, problem: 'not-a-backup' };
  }
  if (
    !isRecord(value) ||
    value.format !== BACKUP_FORMAT ||
    !Number.isInteger(value.v) ||
    (value.v as number) < 1 ||
    typeof value.exportedAt !== 'string' ||
    Number.isNaN(Date.parse(value.exportedAt)) ||
    !isRecord(value.keys)
  ) {
    return { ok: false, problem: 'not-a-backup' };
  }
  if ((value.v as number) > BACKUP_VERSION) return { ok: false, problem: 'too-new' };
  const keys: Record<string, unknown> = {};
  for (const [key, data] of Object.entries(value.keys)) {
    if (isProgressKey(key)) keys[key] = data;
  }
  const backup: Backup = {
    format: BACKUP_FORMAT,
    v: value.v as number,
    exportedAt: value.exportedAt,
    keys,
  };
  return hasProgress(backup) ? { ok: true, backup } : { ok: false, problem: 'empty' };
}

/**
 * Replaces this browser's progress with the backup's: its keys are written, then progress keys
 * it doesn't have are removed. Returns false if the browser couldn't save all of it; what it
 * couldn't save is kept for this visit only, as with any save that fails.
 */
export function restoreBackup(store: KeyValueStore, backup: Backup): boolean {
  let saved = true;
  for (const [key, data] of Object.entries(backup.keys)) {
    if (isProgressKey(key)) saved = store.set(key, JSON.stringify(data)) && saved;
  }
  for (const key of store.keys(KEY_PREFIX)) {
    if (isProgressKey(key) && !Object.hasOwn(backup.keys, key)) store.remove(key);
  }
  return saved;
}
