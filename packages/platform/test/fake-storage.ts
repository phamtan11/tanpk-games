import type { StorageBackend } from '../src/store.ts';

/** An in-memory Storage that can be told to fail like a real browser does. */
export class FakeStorage implements StorageBackend {
  values = new Map<string, string>();
  /** Reads throw, as when storage is blocked. */
  failReads = false;
  /** Writes throw, as with a full quota or Safari's old private mode. */
  failWrites = false;

  getItem(key: string): string | null {
    if (this.failReads) throw new Error('SecurityError: storage is blocked');
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('QuotaExceededError: the quota has been exceeded');
    this.values.set(key, value);
  }
  removeItem(key: string): void {
    if (this.failWrites) throw new Error('QuotaExceededError: the quota has been exceeded');
    this.values.delete(key);
  }
  key(index: number): string | null {
    if (this.failReads) throw new Error('SecurityError: storage is blocked');
    return [...this.values.keys()][index] ?? null;
  }
  get length(): number {
    if (this.failReads) throw new Error('SecurityError: storage is blocked');
    return this.values.size;
  }
}
