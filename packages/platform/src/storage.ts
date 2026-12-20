/**
 * Per-game saved data (docs/technical-architecture.md §4, "Storage").
 *
 * Key `tanpk-play:game:<id>` holds `{ v, data, updatedAt }`. Older versions go through the
 * game's `migrate`. Anything unreadable (bad JSON, a wrong shape, a newer version than the
 * game knows, or a failed migration) is copied to `<key>:corrupt` and the game starts fresh.
 * Loading never throws.
 */
import { KEY_PREFIX, isRecord, writeJson, type KeyValueStore } from './store.ts';
import type { GameStorage, Migrate } from './types.ts';

export const gameKey = (id: string) => `${KEY_PREFIX}game:${id}`;

export interface SavedRecord {
  v: number;
  data: unknown;
  updatedAt: string;
}

export interface GameStorageOptions {
  /** The game's permanent id (its manifest id). */
  id: string;
  /** The manifest's `storageVersion`. */
  version: number;
  migrate?: Migrate | undefined;
  store: KeyValueStore;
  now?: () => Date;
}

function isSavedRecord(value: unknown): value is SavedRecord {
  return (
    isRecord(value) &&
    Number.isInteger(value.v) &&
    (value.v as number) >= 1 &&
    'data' in value &&
    typeof value.updatedAt === 'string'
  );
}

export function createGameStorage<T>({
  id,
  version,
  migrate,
  store,
  now = () => new Date(),
}: GameStorageOptions): GameStorage<T> {
  const key = gameKey(id);

  const write = (data: unknown) =>
    writeJson(store, key, {
      v: version,
      data,
      updatedAt: now().toISOString(),
    } satisfies SavedRecord);

  /** Keeps the unreadable value for a human to inspect, then starts fresh. */
  const reset = (raw: string): undefined => {
    store.set(`${key}:corrupt`, raw);
    store.remove(key);
    return undefined;
  };

  return {
    load() {
      const raw = store.get(key);
      if (raw === null) return undefined;

      let record: unknown;
      try {
        record = JSON.parse(raw);
      } catch {
        return reset(raw);
      }
      if (!isSavedRecord(record) || record.v > version) return reset(raw);
      if (record.v === version) return record.data as T;

      if (!migrate) return reset(raw);
      try {
        const upgraded = migrate(record.v, record.data);
        write(upgraded);
        return upgraded as T;
      } catch {
        return reset(raw);
      }
    },
    save(data) {
      write(data);
    },
    clear() {
      store.remove(key);
    },
  };
}
