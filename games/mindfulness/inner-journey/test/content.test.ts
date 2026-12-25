import { describe, expect, it } from 'vitest';
import { LANGUAGE_NAMES, texts } from '../src/content/index.ts';
import manifest from '../src/manifest.ts';

const en = texts('en');
const vi = texts('vi');

/** Every text, by its path: "lost.title". */
function flatten(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, item]) =>
    flatten(item, path ? `${path}.${key}` : key),
  );
}

describe('the texts', () => {
  const english = new Map(flatten(en));
  const vietnamese = new Map(flatten(vi));

  it('are all there in both languages', () => {
    expect([...vietnamese.keys()]).toEqual([...english.keys()]);
    for (const [path, text] of [...english, ...vietnamese]) expect(text.trim(), path).toBe(text);
    for (const [path, text] of [...english, ...vietnamese]) expect(text, path).not.toBe('');
  });

  it('are Vietnamese in Vietnamese', () => {
    // The game's name is the same in both.
    const same = [...vietnamese].filter(([path, text]) => english.get(path) === text);
    expect(same.map(([path]) => path)).toEqual(['title']);
    // Composed letters (NFC), so every font finds its accents.
    for (const [path, text] of vietnamese) expect(text.normalize('NFC'), path).toBe(text);
  });

  it('say the same thing as the portal does', () => {
    expect(en.title).toBe(manifest.title);
    expect(en.pitch).toBe(manifest.pitch);
    expect(vi.pitch).toBe(manifest.translations?.vi.pitch);
  });

  it('name each language in that language', () => {
    expect(LANGUAGE_NAMES.map(({ name }) => name)).toEqual(['English', 'Tiếng Việt']);
  });
});
