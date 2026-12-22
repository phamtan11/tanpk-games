/**
 * A key-value store that never throws.
 *
 * Browsers can refuse localStorage: private modes, a full quota, blocked cookies, sandboxed
 * frames. When a read or write fails, the value is kept in memory for the rest of the visit
 * and `onFailure` runs once, so the shell can say "Progress can't be saved in this browser."
 */

/** All keys start with this. Export and import (backup.ts) move every `tanpk-play:*` key. */
export const KEY_PREFIX = 'tanpk-play:';

export interface KeyValueStore {
  get(key: string): string | null;
  /** Returns false if the value couldn't be stored in the browser (it is kept in memory). */
  set(key: string, value: string): boolean;
  remove(key: string): void;
  /** The keys that start with `prefix`, sorted, including values kept in memory after a failure. */
  keys(prefix: string): string[];
  /** True once any read or write has failed. */
  readonly failed: boolean;
}

/** The parts of the Web Storage API this uses, so tests can pass a fake. */
export type StorageBackend = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

/**
 * Wraps a Storage backend. `backend` is a function so that merely touching `localStorage`,
 * which throws in some browsers, happens inside the try.
 */
export function createStore(
  backend: () => StorageBackend | undefined,
  onFailure?: () => void,
): KeyValueStore {
  const memory = new Map<string, string | null>();
  let failed = false;

  const fail = () => {
    if (!failed) {
      failed = true;
      onFailure?.();
    }
  };

  const storage = (): StorageBackend | undefined => {
    try {
      const found = backend();
      if (!found) fail();
      return found;
    } catch {
      fail();
      return undefined;
    }
  };

  return {
    get failed() {
      return failed;
    },
    get(key) {
      // A value written to memory after a failure is newer than anything in the backend.
      if (memory.has(key)) return memory.get(key) ?? null;
      try {
        return storage()?.getItem(key) ?? null;
      } catch {
        fail();
        return null;
      }
    },
    set(key, value) {
      try {
        const target = storage();
        if (target) {
          target.setItem(key, value);
          memory.delete(key);
          return true;
        }
      } catch {
        fail();
      }
      memory.set(key, value);
      return false;
    },
    remove(key) {
      // Remember the removal too, in case the backend refuses it.
      memory.set(key, null);
      try {
        const target = storage();
        if (target) {
          target.removeItem(key);
          memory.delete(key);
        }
      } catch {
        fail();
      }
    },
    keys(prefix) {
      const found = new Set<string>();
      try {
        const target = storage();
        for (let i = 0; target && i < target.length; i += 1) {
          const key = target.key(i);
          if (key?.startsWith(prefix)) found.add(key);
        }
      } catch {
        fail();
      }
      // What memory holds is newer: values written, and keys removed, after a failure.
      for (const [key, value] of memory) {
        if (!key.startsWith(prefix)) continue;
        if (value === null) found.delete(key);
        else found.add(key);
      }
      return [...found].sort();
    },
  };
}

/** The browser's localStorage, safely. */
export function browserStore(onFailure?: () => void): KeyValueStore {
  return createStore(() => globalThis.localStorage, onFailure);
}

/** A store that lives only in memory: for tests and for games previewed outside the portal. */
export function memoryStore(): KeyValueStore {
  const values = new Map<string, string>();
  return createStore(
    () => ({
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => void values.set(key, value),
      removeItem: (key) => void values.delete(key),
      key: (index) => [...values.keys()][index] ?? null,
      length: values.size,
    }),
    undefined,
  );
}

/** Reads a JSON value, or undefined if it's missing or not valid JSON. */
export function readJson(store: KeyValueStore, key: string): unknown {
  const raw = store.get(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

export function writeJson(store: KeyValueStore, key: string, value: unknown): boolean {
  return store.set(key, JSON.stringify(value));
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
