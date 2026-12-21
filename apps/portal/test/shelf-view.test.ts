import { describe, expect, it } from 'vitest';
import {
  actionLabel,
  bestLabel,
  completionsLabel,
  exportedText,
  IMPORT_PROBLEMS,
  importedText,
  importQuestion,
  lastPlayedLabel,
  listOf,
  shelfRows,
} from '../src/lib/shelf-view.ts';

describe('lastPlayedLabel', () => {
  // Local times, so the test holds in any time zone.
  const now = new Date(2026, 11, 20, 9, 0);

  it('says today and yesterday by calendar day, not by 24 hours', () => {
    expect(lastPlayedLabel(new Date(2026, 11, 20, 0, 5).toISOString(), now)).toBe('Today');
    expect(lastPlayedLabel(new Date(2026, 11, 19, 23, 55).toISOString(), now)).toBe('Yesterday');
    expect(lastPlayedLabel(new Date(2026, 11, 19, 0, 5).toISOString(), now)).toBe('Yesterday');
  });

  it('gives the date for anything older', () => {
    expect(lastPlayedLabel(new Date(2026, 11, 18, 12, 0).toISOString(), now)).toBe('18 Dec 2026');
    expect(lastPlayedLabel(new Date(2025, 0, 3, 12, 0).toISOString(), now)).toBe('3 Jan 2025');
  });
});

describe('completionsLabel', () => {
  it('reads like a sentence', () => {
    expect(completionsLabel(0)).toBe('Not yet');
    expect(completionsLabel(1)).toBe('Once');
    expect(completionsLabel(2)).toBe('Twice');
    expect(completionsLabel(3)).toBe('3 times');
    expect(completionsLabel(1200)).toBe('1,200 times');
  });
});

describe('bestLabel', () => {
  it('groups thousands', () => {
    expect(bestLabel(1640)).toBe('1,640');
    expect(bestLabel(8)).toBe('8');
  });
});

describe('actionLabel', () => {
  it('continues an unfinished game, and offers another go after a finish', () => {
    expect(actionLabel({ lastPlayed: 'x', completions: 0 })).toBe('Continue');
    expect(actionLabel({ lastPlayed: 'x', completions: 2 })).toBe('Play again');
  });
});

describe('shelfRows', () => {
  it('puts the most recent first and skips games the portal no longer has', () => {
    const shelf = {
      old: { lastPlayed: '2026-12-01T10:00:00.000Z', completions: 1 },
      gone: { lastPlayed: '2026-12-19T10:00:00.000Z', completions: 0 },
      recent: { lastPlayed: '2026-12-18T10:00:00.000Z', completions: 0 },
    };
    expect(shelfRows(shelf, ['old', 'recent']).map(([id]) => id)).toEqual(['recent', 'old']);
    expect(shelfRows({}, ['old'])).toEqual([]);
  });
});

describe('moving progress', () => {
  it('lists games the way people write them', () => {
    expect(listOf(['Vocabulary Challenge'])).toBe('Vocabulary Challenge');
    expect(listOf(['A', 'B'])).toBe('A and B');
    expect(listOf(['A', 'B', 'C'])).toBe('A, B and C');
  });

  it('says what was exported, and where', () => {
    expect(exportedText(['A', 'B'], 'tanpk-play-progress-2026-12-22.json')).toBe(
      'Exported your progress in A and B to tanpk-play-progress-2026-12-22.json.',
    );
    expect(exportedText([], 'x.json')).toBe('Exported your progress to x.json.');
  });

  it('asks before an import replaces progress', () => {
    const at = new Date(2026, 11, 22, 9).toISOString();
    expect(importQuestion(['A'], at, false)).toBe(
      'This file has your progress in A, exported on 22 Dec 2026.',
    );
    expect(importQuestion([], at, true)).toBe(
      'This file has your progress, exported on 22 Dec 2026. Importing it replaces the progress in this browser.',
    );
  });

  it('explains every problem in words', () => {
    for (const text of Object.values(IMPORT_PROBLEMS)) expect(text).toMatch(/^That .+\.$/);
    expect(importedText(true)).toMatch(/^Imported\./);
    expect(importedText(false)).toMatch(/this visit only/);
  });
});
