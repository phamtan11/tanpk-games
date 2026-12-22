import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  browserStore,
  createStore,
  isRecord,
  memoryStore,
  readJson,
  writeJson,
} from '../src/store.ts';
import { FakeStorage } from './fake-storage.ts';

describe('createStore', () => {
  it('reads and writes through to the backend', () => {
    const backend = new FakeStorage();
    const store = createStore(() => backend);
    expect(store.set('a', '1')).toBe(true);
    expect(backend.values.get('a')).toBe('1');
    expect(store.get('a')).toBe('1');
    store.remove('a');
    expect(store.get('a')).toBeNull();
    expect(store.failed).toBe(false);
  });

  it('keeps working in memory when storage is blocked, and reports it once', () => {
    const onFailure = vi.fn();
    const store = createStore(() => {
      throw new Error('SecurityError: access denied');
    }, onFailure);
    expect(store.get('a')).toBeNull();
    expect(store.set('a', '1')).toBe(false);
    expect(store.get('a')).toBe('1');
    store.set('b', '2');
    expect(store.failed).toBe(true);
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('treats a missing backend as a failure', () => {
    const onFailure = vi.fn();
    const store = createStore(() => undefined, onFailure);
    expect(store.set('a', '1')).toBe(false);
    expect(store.get('a')).toBe('1');
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('keeps a write in memory when the quota is full', () => {
    const backend = new FakeStorage();
    const onFailure = vi.fn();
    const store = createStore(() => backend, onFailure);
    store.set('a', 'old');
    backend.failWrites = true;
    expect(store.set('a', 'new')).toBe(false);
    expect(store.get('a')).toBe('new');
    expect(backend.values.get('a')).toBe('old');
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('goes back to the backend once a write succeeds again', () => {
    const backend = new FakeStorage();
    const store = createStore(() => backend);
    backend.failWrites = true;
    store.set('a', 'memory');
    backend.failWrites = false;
    expect(store.set('a', 'stored')).toBe(true);
    backend.values.set('a', 'changed elsewhere');
    expect(store.get('a')).toBe('changed elsewhere');
  });

  it('remembers a removal the backend refused', () => {
    const backend = new FakeStorage();
    const store = createStore(() => backend);
    store.set('a', '1');
    backend.failWrites = true;
    store.remove('a');
    expect(store.get('a')).toBeNull();
  });

  it('lists the keys with a prefix, sorted', () => {
    const backend = new FakeStorage();
    const store = createStore(() => backend);
    store.set('tanpk-play:shelf', '{}');
    store.set('other', '1');
    store.set('tanpk-play:game:b', '{}');
    store.set('tanpk-play:game:a', '{}');
    expect(store.keys('tanpk-play:')).toEqual([
      'tanpk-play:game:a',
      'tanpk-play:game:b',
      'tanpk-play:shelf',
    ]);
    expect(store.keys('tanpk-play:game:')).toEqual(['tanpk-play:game:a', 'tanpk-play:game:b']);
  });

  it('lists what memory holds after a failure, and leaves out what it removed', () => {
    const backend = new FakeStorage();
    const store = createStore(() => backend);
    store.set('p:kept', '1');
    store.set('p:gone', '1');
    backend.failWrites = true;
    store.set('p:new', '1');
    store.remove('p:gone');
    expect(store.keys('p:')).toEqual(['p:kept', 'p:new']);

    backend.failReads = true;
    expect(store.keys('p:')).toEqual(['p:new']);
    expect(store.failed).toBe(true);
  });

  it('returns nothing when a read fails', () => {
    const backend = new FakeStorage();
    const onFailure = vi.fn();
    const store = createStore(() => backend, onFailure);
    backend.failReads = true;
    expect(store.get('a')).toBeNull();
    expect(onFailure).toHaveBeenCalledTimes(1);
  });
});

describe('browserStore', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses localStorage', () => {
    const backend = new FakeStorage();
    vi.stubGlobal('localStorage', backend);
    browserStore().set('a', '1');
    expect(backend.values.get('a')).toBe('1');
  });

  it('survives a browser where touching localStorage throws', () => {
    const onFailure = vi.fn();
    vi.stubGlobal('localStorage', undefined);
    const store = browserStore(onFailure);
    store.set('a', '1');
    expect(store.get('a')).toBe('1');
    expect(onFailure).toHaveBeenCalledTimes(1);
  });
});

describe('memoryStore', () => {
  it('stores values for this visit', () => {
    const store = memoryStore();
    store.set('a', '1');
    expect(store.get('a')).toBe('1');
    store.remove('a');
    expect(store.get('a')).toBeNull();
  });
});

describe('JSON helpers', () => {
  it('round-trips a value', () => {
    const store = memoryStore();
    writeJson(store, 'k', { a: [1, 2] });
    expect(readJson(store, 'k')).toEqual({ a: [1, 2] });
  });

  it('returns undefined for a missing key or invalid JSON', () => {
    const store = memoryStore();
    expect(readJson(store, 'missing')).toBeUndefined();
    store.set('bad', '{not json');
    expect(readJson(store, 'bad')).toBeUndefined();
  });

  it('recognises plain objects only', () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord([])).toBe(false);
    expect(isRecord(null)).toBe(false);
    expect(isRecord('x')).toBe(false);
  });
});
