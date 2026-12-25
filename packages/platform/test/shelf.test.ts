import { describe, expect, it } from 'vitest';
import { SHELF_KEY, readShelf, recordPlayed, recordResult } from '../src/shelf.ts';
import { memoryStore } from '../src/store.ts';

const monday = new Date('2026-12-21T09:00:00Z');
const tuesday = new Date('2026-12-22T09:00:00Z');

describe('shelf', () => {
  it('is empty at first', () => {
    expect(readShelf(memoryStore())).toEqual({});
  });

  it('records when a game was opened, keeping what it already knew', () => {
    const store = memoryStore();
    expect(recordPlayed(store, 'vocab', monday)).toEqual({
      lastPlayed: monday.toISOString(),
      completions: 0,
    });
    recordResult(store, 'vocab', { completed: true, score: 900, summary: '9 of 10' }, monday);
    expect(recordPlayed(store, 'vocab', tuesday)).toEqual({
      lastPlayed: tuesday.toISOString(),
      completions: 1,
      best: 900,
      lastResult: '9 of 10',
    });
  });

  it('counts completions, keeps the best score and the last summary', () => {
    const store = memoryStore();
    recordResult(store, 'vocab', { completed: true, score: 1200, summary: '8 of 10' }, monday);
    recordResult(store, 'vocab', { completed: false, score: 400, summary: 'Stopped at 4' }, monday);
    const entry = recordResult(
      store,
      'vocab',
      { completed: true, score: 1640, summary: '9 of 10' },
      tuesday,
    );
    expect(entry).toEqual({
      lastPlayed: tuesday.toISOString(),
      completions: 2,
      best: 1640,
      lastResult: '9 of 10',
    });
    expect(readShelf(store)).toEqual({ vocab: entry });
  });

  it('keeps the best when a result has no score, or a score that is not a number', () => {
    const store = memoryStore();
    recordResult(store, 'sim', { completed: true, summary: 'Ending: Late, but together' }, monday);
    expect(readShelf(store).sim?.best).toBeUndefined();
    recordResult(store, 'sim', { completed: true, score: 3, summary: 'x' }, monday);
    recordResult(store, 'sim', { completed: true, score: Number.NaN, summary: 'y' }, monday);
    expect(readShelf(store).sim?.best).toBe(3);
  });

  it('remembers the language of the last result, and forgets it with the next', () => {
    const store = memoryStore();
    const walk = {
      completed: false,
      summary: 'Dòng sông: ở Bờ Thức Giấc',
      language: 'vi',
    } as const;
    expect(recordResult(store, 'walk', walk, monday).lastResultLanguage).toBe('vi');
    expect(recordPlayed(store, 'walk', tuesday).lastResultLanguage).toBe('vi');
    expect(readShelf(store).walk?.lastResultLanguage).toBe('vi');
    const next = recordResult(store, 'walk', { completed: false, summary: 'Hand 2' }, tuesday);
    expect(next).not.toHaveProperty('lastResultLanguage');
  });

  it('drops invalid saved data instead of breaking', () => {
    const store = memoryStore();
    store.set(SHELF_KEY, 'not json');
    expect(readShelf(store)).toEqual({});
    store.set(SHELF_KEY, JSON.stringify({ v: 2, games: {} }));
    expect(readShelf(store)).toEqual({});
    store.set(
      SHELF_KEY,
      JSON.stringify({
        v: 1,
        games: {
          good: { lastPlayed: monday.toISOString(), completions: 2, best: 5, lastResult: 'ok' },
          noDate: { completions: 1 },
          badDate: { lastPlayed: 'yesterday' },
          odd: { lastPlayed: monday.toISOString(), completions: -1, best: 'high' },
          french: {
            lastPlayed: monday.toISOString(),
            completions: 0,
            lastResult: 'fini',
            lastResultLanguage: 'fr',
          },
          // A language with no result to describe.
          alone: { lastPlayed: monday.toISOString(), completions: 0, lastResultLanguage: 'vi' },
          notObject: 3,
        },
      }),
    );
    expect(readShelf(store)).toEqual({
      good: { lastPlayed: monday.toISOString(), completions: 2, best: 5, lastResult: 'ok' },
      odd: { lastPlayed: monday.toISOString(), completions: 0 },
      french: { lastPlayed: monday.toISOString(), completions: 0, lastResult: 'fini' },
      alone: { lastPlayed: monday.toISOString(), completions: 0 },
    });
  });
});
