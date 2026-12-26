import { describe, expect, it } from 'vitest';
import type { GameManifest } from '@tanpk-games/platform';
import teaser from '@tanpk-games/em-simulator/teaser';
import { categories } from '../src/categories.ts';
import { loaderFor } from '../src/lib/loaders.ts';
import { hasPlayPage, privateGames, registry, routedGames } from '../src/registry.ts';

const manifests = [...registry, ...privateGames].map((entry) => entry.manifest);

describe('categories', () => {
  it('has the five categories, each with its own ink and shape', () => {
    expect(categories.map((c) => c.id).sort()).toEqual(
      ['english', 'management', 'mindfulness', 'puzzle', 'strategy'].sort(),
    );
    expect(new Set(categories.map((c) => c.ink)).size).toBe(5);
    expect(new Set(categories.map((c) => c.shape)).size).toBe(5);
  });
});

describe('registry', () => {
  it('has unique ids, and unique slugs within each category', () => {
    expect(new Set(manifests.map((m) => m.id)).size).toBe(manifests.length);
    const paths = manifests.map((m) => `${m.category}/${m.slug}`);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('has at most one featured game', () => {
    expect(manifests.filter((m) => m.featured).length).toBeLessThanOrEqual(1);
  });

  it('only gives a game a play page when the page can load it', () => {
    for (const entry of registry) {
      if (hasPlayPage(entry)) expect(loaderFor(entry.manifest.id)).toBeTypeOf('function');
    }
  });

  it('keeps tryouts for previews off the live site, code and all', () => {
    const previews = registry.filter((entry) => entry.tryout === 'previews');
    // None now. Add its id here, and to PREVIEW_IDS in scripts/check-budgets.mjs.
    expect(previews.map((entry) => entry.manifest.id)).toEqual([]);
    for (const entry of previews) expect(loaderFor(entry.manifest.id)).toBeUndefined();
    expect(hasPlayPage({ manifest: registry[0]!.manifest, tryout: 'previews' })).toBe(false);
  });

  it('gives a workshop game a play page only when marked tryout', () => {
    const workshop = registry.filter((entry) => entry.manifest.status === 'workshop');
    for (const entry of workshop) expect(hasPlayPage(entry)).toBe(entry.tryout === true);
    expect(hasPlayPage({ manifest: workshop[0]!.manifest, tryout: true })).toBe(true);
    expect(hasPlayPage({ manifest: workshop[0]!.manifest })).toBe(false);
  });

  it('keeps private games off every listing, and off the live site and previews, code and all', () => {
    expect(privateGames.map((entry) => entry.manifest.id)).toEqual(['poker']);
    for (const entry of privateGames) {
      expect(registry.map((listed) => listed.manifest.id)).not.toContain(entry.manifest.id);
      expect(routedGames).not.toContain(entry);
      expect(loaderFor(entry.manifest.id)).toBeUndefined();
      // In the owner's build it has a play page, so it needs a loader there.
      expect(hasPlayPage(entry)).toBe(true);
    }
  });

  it('gives pages to the listed games only, outside the e2e and private builds', () => {
    expect(routedGames).toEqual(registry);
    expect(loaderFor('fixture-game')).toBeUndefined();
  });
});

describe.each(manifests.map((m): [string, GameManifest] => [m.id, m]))('manifest %s', (_, m) => {
  it('uses URL-safe ids and slugs', () => {
    expect(m.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(m.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('belongs to a known category', () => {
    expect(categories.map((c) => c.id)).toContain(m.category);
  });

  it('has the copy the detail page needs', () => {
    expect(m.title.trim()).not.toBe('');
    expect(m.pitch).toMatch(/[.!?]$/);
    expect(m.howToPlay.length).toBeGreaterThanOrEqual(1);
    expect(m.howToPlay.length).toBeLessThanOrEqual(3);
    expect(m.difficulty.label.trim()).not.toBe('');
  });

  it('uses sentence case in its title and labels', () => {
    // Every word after the first starts lower case, except names. Titles are names, so
    // only labels are checked.
    expect(m.difficulty.label.slice(1)).toBe(m.difficulty.label.slice(1).toLowerCase());
  });

  it('is in one language, or in English with a translation, never both', () => {
    expect(m.language && m.translations).toBeUndefined();
    const vietnamese = m.language?.pitch ?? m.translations?.vi.pitch;
    if (vietnamese === undefined) return;
    expect(vietnamese).toMatch(/[.!?]$/);
    expect(vietnamese).not.toBe(m.pitch);
  });

  it('has a real release date and a sensible playtime', () => {
    expect(m.releasedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(m.releasedOn))).toBe(false);
    expect(m.playtime.minutes).toBeGreaterThan(0);
    expect(m.playtime.minutes).toBeLessThanOrEqual(60);
    expect(Number.isInteger(m.storageVersion) && m.storageVersion >= 1).toBe(true);
  });

  it('has box art that is safe to inline and within budget', () => {
    expect(m.art.trim()).toMatch(/^<svg\b[^>]*viewBox="0 0 800 250"/);
    expect(m.art.trim()).toMatch(/<\/svg>$/);
    expect(new TextEncoder().encode(m.art).length).toBeLessThan(4096);
    // The CSP blocks inline style attributes, and box art must never carry script.
    expect(m.art).not.toMatch(/\sstyle=/);
    expect(m.art).not.toMatch(/<script|<style|\son[a-z]+=/i);
  });
});

describe('the home page teaser', () => {
  it('has at least two choices, each with an outcome and a coach note', () => {
    expect(teaser.choices.length).toBeGreaterThanOrEqual(2);
    expect(new Set(teaser.choices.map((c) => c.key)).size).toBe(teaser.choices.length);
    for (const choice of teaser.choices) {
      expect(choice.result.text.trim()).not.toBe('');
      expect(choice.result.note.trim()).not.toBe('');
      expect(choice.result.deltas.length).toBeGreaterThan(0);
    }
  });
});
