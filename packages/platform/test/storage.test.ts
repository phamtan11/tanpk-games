import { describe, expect, it, vi } from 'vitest';
import { createGameStorage, gameKey } from '../src/storage.ts';
import { createStore, memoryStore, type KeyValueStore } from '../src/store.ts';
import { FakeStorage } from './fake-storage.ts';

const now = () => new Date('2026-12-20T09:40:00Z');
const KEY = gameKey('vocab');

function setup(
  options: { version?: number; migrate?: (v: number, data: unknown) => unknown } = {},
) {
  const store = memoryStore();
  const storage = createGameStorage<{ words: number }>({
    id: 'vocab',
    version: options.version ?? 1,
    migrate: options.migrate,
    store,
    now,
  });
  return { store, storage };
}

const raw = (store: KeyValueStore, key = KEY) => store.get(key);

describe('createGameStorage', () => {
  it('round-trips data under the game key, with its version and time', () => {
    const { store, storage } = setup();
    expect(storage.load()).toBeUndefined();
    storage.save({ words: 12 });
    expect(storage.load()).toEqual({ words: 12 });
    expect(JSON.parse(raw(store) ?? '')).toEqual({
      v: 1,
      data: { words: 12 },
      updatedAt: '2026-12-20T09:40:00.000Z',
    });
  });

  it('keeps each game separate', () => {
    const store = memoryStore();
    const a = createGameStorage({ id: 'a', version: 1, store });
    const b = createGameStorage({ id: 'b', version: 1, store });
    a.save('A');
    b.save('B');
    expect(a.load()).toBe('A');
    expect(b.load()).toBe('B');
    a.clear();
    expect(a.load()).toBeUndefined();
    expect(b.load()).toBe('B');
  });

  it('migrates older data, then saves it in the new version', () => {
    const migrate = vi.fn((from: number, data: unknown) => {
      expect(from).toBe(1);
      return { words: (data as { learned: string[] }).learned.length };
    });
    const { store, storage } = setup({ version: 2, migrate });
    store.set(KEY, JSON.stringify({ v: 1, data: { learned: ['a', 'b'] }, updatedAt: 'x' }));
    expect(storage.load()).toEqual({ words: 2 });
    expect(JSON.parse(raw(store) ?? '').v).toBe(2);
    storage.load();
    expect(migrate).toHaveBeenCalledTimes(1);
  });

  describe('starts fresh and keeps a backup when the data is unreadable', () => {
    const cases: [string, string, { version?: number; migrate?: () => never }?][] = [
      ['corrupt JSON', '{"v":1,"data":'],
      ['the wrong shape', JSON.stringify({ words: 3 })],
      ['a version below 1', JSON.stringify({ v: 0, data: {}, updatedAt: 'x' })],
      ['a version newer than the game', JSON.stringify({ v: 3, data: {}, updatedAt: 'x' })],
      [
        'an old version and no migration',
        JSON.stringify({ v: 1, data: {}, updatedAt: 'x' }),
        { version: 2 },
      ],
      [
        'a migration that fails',
        JSON.stringify({ v: 1, data: {}, updatedAt: 'x' }),
        {
          version: 2,
          migrate: () => {
            throw new Error('no');
          },
        },
      ],
    ];

    it.each(cases)('%s', (_, value, options) => {
      const { store, storage } = setup(options);
      store.set(KEY, value);
      expect(() => storage.load()).not.toThrow();
      expect(storage.load()).toBeUndefined();
      expect(raw(store, `${KEY}:corrupt`)).toBe(value);
      expect(raw(store)).toBeNull();
    });
  });

  it('keeps playing in memory when the quota is full', () => {
    const backend = new FakeStorage();
    const onFailure = vi.fn();
    const store = createStore(() => backend, onFailure);
    const storage = createGameStorage({ id: 'vocab', version: 1, store, now });
    backend.failWrites = true;
    expect(() => storage.save({ words: 1 })).not.toThrow();
    expect(storage.load()).toEqual({ words: 1 });
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('keeps playing in memory in private mode', () => {
    const store = createStore(() => {
      throw new Error('SecurityError');
    });
    const storage = createGameStorage({ id: 'vocab', version: 1, store, now });
    expect(storage.load()).toBeUndefined();
    storage.save({ words: 5 });
    expect(storage.load()).toEqual({ words: 5 });
  });
});
