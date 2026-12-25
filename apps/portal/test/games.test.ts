import { describe, expect, it } from 'vitest';
import type { GameManifest } from '@tanpk-games/platform';
import { prepareArt } from '../src/lib/art.ts';
import {
  detailUrl,
  difficultyWord,
  gameCount,
  gamesIn,
  inWords,
  isNew,
  lengthOf,
  playUrl,
  playtimeLabel,
  shelfOrder,
  shelfSummary,
  statusTag,
} from '../src/lib/games.ts';
import type { RegistryEntry } from '../src/registry.ts';

function game(overrides: Partial<GameManifest> = {}): GameManifest {
  return {
    id: 'test-game',
    category: 'puzzle',
    slug: 'test-game',
    title: 'Test Game',
    pitch: 'A test.',
    status: 'workshop',
    difficulty: { level: 1, label: 'Easy' },
    playtime: { minutes: 5, per: 'round' },
    tech: 'dom',
    howToPlay: ['Play it.'],
    releasedOn: '2026-12-01',
    art: '<svg viewBox="0 0 800 250"></svg>',
    storageVersion: 1,
    ...overrides,
  };
}
const entries = (...games: GameManifest[]): RegistryEntry[] =>
  games.map((manifest) => ({ manifest }));

describe('shelf order', () => {
  it('puts playable games first and keeps registry order within each group', () => {
    const a = game({ id: 'a' });
    const b = game({ id: 'b', status: 'playable' });
    const c = game({ id: 'c' });
    const d = game({ id: 'd', status: 'playable' });
    expect(shelfOrder(entries(a, b, c, d)).map((m) => m.id)).toEqual(['b', 'd', 'a', 'c']);
  });

  it('filters by category', () => {
    const list = entries(game({ id: 'a', category: 'english' }), game({ id: 'b' }));
    expect(gamesIn('english', list).map((m) => m.id)).toEqual(['a']);
    expect(gamesIn('strategy', list)).toEqual([]);
  });
});

describe('URLs', () => {
  it('builds detail and play URLs with trailing slashes', () => {
    const g = game({ category: 'english', slug: 'word-game' });
    expect(detailUrl(g)).toBe('/games/english/word-game/');
    expect(playUrl(g)).toBe('/games/english/word-game/play/');
  });
});

describe('labels', () => {
  it('gives the unit only when playtime is not one sitting', () => {
    expect(playtimeLabel({ minutes: 5, per: 'round' })).toBe('5 min');
    expect(playtimeLabel({ minutes: 12, per: 'session' })).toBe('12 min');
    expect(playtimeLabel({ minutes: 15, per: 'week' })).toBe('15 min a week');
    expect(playtimeLabel({ minutes: 3, per: 'grid' })).toBe('3 min a grid');
    expect(playtimeLabel({ minutes: 8, per: 'meeting' })).toBe('8 min a meeting');
  });

  it('names difficulty levels and playtime buckets', () => {
    expect([1, 2, 3].map((l) => difficultyWord(l as 1 | 2 | 3))).toEqual([
      'Easy',
      'Medium',
      'Hard',
    ]);
    expect(lengthOf(game({ playtime: { minutes: 9, per: 'round' } }))).toBe('short');
    expect(lengthOf(game({ playtime: { minutes: 10, per: 'round' } }))).toBe('long');
  });

  it('counts games', () => {
    expect(gameCount(1)).toBe('1 game');
    expect(gameCount(2)).toBe('2 games');
    expect(gameCount(0)).toBe('0 games');
    expect([1, 5, 10, 12].map(inWords)).toEqual(['One', 'Five', 'Ten', '12']);
  });
});

describe('status', () => {
  const now = new Date('2026-12-20T12:00:00Z');

  it('marks workshop games, whatever their date', () => {
    expect(statusTag(game({ releasedOn: '2026-12-20' }), now)).toBe('In the workshop');
  });

  it('marks playable games as new for 30 days', () => {
    expect(isNew(game({ status: 'playable', releasedOn: '2026-11-21' }), now)).toBe(true);
    expect(isNew(game({ status: 'playable', releasedOn: '2026-11-19' }), now)).toBe(false);
    expect(statusTag(game({ status: 'playable', releasedOn: '2026-12-10' }), now)).toBe('New');
    expect(statusTag(game({ status: 'playable', releasedOn: '2026-01-01' }), now)).toBeUndefined();
  });

  it('summarises the shelf honestly', () => {
    const workshop = game();
    const playable = game({ status: 'playable' });
    expect(shelfSummary([workshop, workshop])).toBe(
      'Nothing is playable yet. These games are in the workshop.',
    );
    expect(shelfSummary([playable, workshop])).toBe(
      'One game to play now. The rest are still in the workshop.',
    );
    expect(shelfSummary([playable, playable])).toBe('Two games to play now.');
  });
});

describe('prepareArt', () => {
  it('makes art fill its panel and hides it from assistive tech', () => {
    const out = prepareArt('  <svg viewBox="0 0 800 250"><rect/></svg>\n');
    expect(out).toMatch(/^<svg preserveAspectRatio="xMidYMid slice" aria-hidden="true"/);
    expect(out).toContain('viewBox="0 0 800 250"');
  });

  it('rejects anything that is not an SVG', () => {
    expect(() => prepareArt('<img src="x">')).toThrow();
  });
});
