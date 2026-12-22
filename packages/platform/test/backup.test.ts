import { describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT,
  MAX_BACKUP_SIZE,
  backupFileName,
  backupGames,
  createBackup,
  hasProgress,
  isProgressKey,
  parseBackup,
  restoreBackup,
  type Backup,
} from '../src/backup.ts';
import { createStore, memoryStore, type KeyValueStore } from '../src/store.ts';
import { FakeStorage } from './fake-storage.ts';

const NOW = new Date('2026-12-22T09:30:00');
const shelf = {
  v: 1,
  games: { 'vocabulary-challenge': { lastPlayed: NOW.toISOString(), completions: 1 } },
};
const vocab = { v: 1, data: { words: {} }, updatedAt: NOW.toISOString() };
const sim = { v: 1, data: { endings: ['late'] }, updatedAt: NOW.toISOString() };

/** A browser with some progress, a copy of unreadable data, and another site's key. */
function device(): KeyValueStore {
  const store = memoryStore();
  store.set('tanpk-play:shelf', JSON.stringify(shelf));
  store.set('tanpk-play:settings', JSON.stringify({ sound: false }));
  store.set('tanpk-play:game:vocabulary-challenge', JSON.stringify(vocab));
  store.set('tanpk-play:game:em-simulator', JSON.stringify(sim));
  store.set('tanpk-play:game:em-simulator:corrupt', '{not json');
  store.set('someone-else', '1');
  return store;
}

const fileFor = (backup: unknown) => JSON.stringify(backup, null, 2);

describe('progress keys', () => {
  it('are the prefix and lower-case words, without copies of unreadable data', () => {
    expect(isProgressKey('tanpk-play:shelf')).toBe(true);
    expect(isProgressKey('tanpk-play:game:em-simulator')).toBe(true);
    expect(isProgressKey('tanpk-play:game:em-simulator:corrupt')).toBe(false);
    expect(isProgressKey('tanpk-play:')).toBe(false);
    expect(isProgressKey('tanpk-play:Game')).toBe(false);
    expect(isProgressKey('tanpk-play:game:')).toBe(false);
    expect(isProgressKey('__proto__')).toBe(false);
    expect(isProgressKey('someone-else')).toBe(false);
  });
});

describe('createBackup', () => {
  it('has every progress key, with its value as JSON', () => {
    const backup = createBackup(device(), NOW);
    expect(backup).toEqual({
      format: BACKUP_FORMAT,
      v: 1,
      exportedAt: NOW.toISOString(),
      keys: {
        'tanpk-play:game:em-simulator': sim,
        'tanpk-play:game:vocabulary-challenge': vocab,
        'tanpk-play:settings': { sound: false },
        'tanpk-play:shelf': shelf,
      },
    });
    expect(hasProgress(backup)).toBe(true);
    expect(backupGames(backup)).toEqual(['em-simulator', 'vocabulary-challenge']);
  });

  it('leaves out values that are not JSON', () => {
    const store = memoryStore();
    store.set('tanpk-play:game:broken', '{oops');
    const backup = createBackup(store, NOW);
    expect(backup.keys).toEqual({});
    expect(hasProgress(backup)).toBe(false);
  });

  it('names the file with the local date', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59))).toBe(
      'tanpk-play-progress-2026-01-05.json',
    );
  });
});

describe('parseBackup', () => {
  const good = createBackup(device(), NOW);

  it('reads an exported file', () => {
    expect(parseBackup(fileFor(good))).toEqual({ ok: true, backup: good });
  });

  it('drops keys that are not progress', () => {
    // JSON.parse makes "__proto__" a key like any other, as a hand-made file would.
    const extra: unknown = JSON.parse(
      '{"__proto__": {"polluted": true}, "someone-else": 1, "tanpk-play:BAD": 1,' +
        ' "tanpk-play:game:em-simulator:corrupt": "x"}',
    );
    const file = fileFor({ ...good, keys: { ...good.keys, ...(extra as object) } });
    expect(file).toContain('"__proto__"');
    const parsed = parseBackup(file);
    expect(parsed.ok && Object.keys(parsed.backup.keys)).toEqual(Object.keys(good.keys));
    expect(parsed.ok && Object.getPrototypeOf(parsed.backup.keys)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('refuses files that are not progress files', () => {
    const problem = (text: string) => {
      const parsed = parseBackup(text);
      return parsed.ok ? 'ok' : parsed.problem;
    };
    expect(problem('not json')).toBe('not-a-backup');
    expect(problem('[]')).toBe('not-a-backup');
    expect(problem(fileFor({ ...good, format: 'something-else' }))).toBe('not-a-backup');
    expect(problem(fileFor({ ...good, v: 0 }))).toBe('not-a-backup');
    expect(problem(fileFor({ ...good, v: 1.5 }))).toBe('not-a-backup');
    expect(problem(fileFor({ ...good, exportedAt: 'yesterday' }))).toBe('not-a-backup');
    expect(problem(fileFor({ ...good, keys: [] }))).toBe('not-a-backup');
    expect(problem(fileFor({ ...good, v: 2 }))).toBe('too-new');
    expect(problem(fileFor({ ...good, keys: { 'someone-else': 1 } }))).toBe('empty');
    expect(problem(' '.repeat(MAX_BACKUP_SIZE + 1))).toBe('too-big');
  });
});

describe('restoreBackup', () => {
  const file: Backup = {
    format: BACKUP_FORMAT,
    v: 1,
    exportedAt: NOW.toISOString(),
    keys: {
      'tanpk-play:shelf': { v: 1, games: {} },
      'tanpk-play:game:em-simulator': { v: 1, data: { endings: ['trust'] }, updatedAt: '' },
    },
  };

  it('replaces the progress, and leaves copies of unreadable data and other keys alone', () => {
    const store = device();
    expect(restoreBackup(store, file)).toBe(true);
    expect(store.keys('')).toEqual([
      'someone-else',
      'tanpk-play:game:em-simulator',
      'tanpk-play:game:em-simulator:corrupt',
      'tanpk-play:shelf',
    ]);
    expect(JSON.parse(store.get('tanpk-play:game:em-simulator') ?? '')).toEqual(
      file.keys['tanpk-play:game:em-simulator'],
    );
  });

  it('round-trips a whole device through a file', () => {
    const from = device();
    const parsed = parseBackup(fileFor(createBackup(from, NOW)));
    if (!parsed.ok) throw new Error(parsed.problem);
    const to = memoryStore();
    to.set('tanpk-play:game:old-game', '{}');
    restoreBackup(to, parsed.backup);
    expect(createBackup(to, NOW)).toEqual(createBackup(from, NOW));
  });

  it('says so when the browser could not save it, and keeps it for this visit', () => {
    const backend = new FakeStorage();
    const store = createStore(() => backend);
    backend.failWrites = true;
    expect(restoreBackup(store, file)).toBe(false);
    expect(store.get('tanpk-play:shelf')).toBe('{"v":1,"games":{}}');
    expect(backend.values.size).toBe(0);
  });
});
