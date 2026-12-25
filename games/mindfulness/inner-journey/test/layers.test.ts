/**
 * The rules between the layers (docs/inner-journey/technical-spec.md, "Modules"), read from the
 * imports themselves: the rules and the content run without a browser, the screens never touch
 * Three.js, and the world knows nothing of Svelte or of what's saved.
 */
import { describe, expect, it } from 'vitest';

declare global {
  interface ImportMeta {
    /** Vite's own, for the one form used here. The game's code has no use for it. */
    glob(
      pattern: string,
      options: { query: '?raw'; import: 'default'; eager: true },
    ): Record<string, string>;
  }
}

const sources = import.meta.glob('../src/**/*.{ts,svelte}', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const read = (file: string) => sources[`../src/${file}`] ?? '';

/** What a file imports, statically or on demand. Types too: `import type` still ties two layers. */
function imports(file: string): string[] {
  const code = read(file);
  const specs = [
    ...code.matchAll(/\b(?:import|export)\s[^;'"]*?from\s*['"]([^'"]+)['"]/g),
    ...code.matchAll(/\bimport\s*['"]([^'"]+)['"]/g),
    ...code.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g),
  ];
  return specs.map((match) => match[1] ?? '');
}

const files = (layer: string) =>
  Object.keys(sources)
    .map((path) => path.replace('../src/', ''))
    .filter((file) => file.startsWith(`${layer}/`));

const all = (layer: string) =>
  files(layer).flatMap((file) => imports(file).map((spec) => ({ file, spec })));

describe('the layers', () => {
  it('are all here, and this test can read their imports', () => {
    for (const layer of ['logic', 'content', 'world', 'ui']) {
      expect(files(layer).length, layer).toBeGreaterThan(0);
    }
    expect(imports('ui/session.svelte.ts')).toContain('../world/world.ts');
    expect(imports('world/world.ts')).toContain('three');
  });

  it('keep the rules and the content free of Three.js, Svelte and the screens', () => {
    for (const { file, spec } of [...all('logic'), ...all('content')]) {
      expect(spec, file).not.toMatch(/^(three|svelte)\b|\/(world|ui)\//);
    }
  });

  it('keep Three.js out of the screens, which only know the way into the world', () => {
    for (const { file, spec } of all('ui')) {
      expect(spec, file).not.toMatch(/^three\b/);
      if (spec.includes('/world/')) expect(spec, file).toBe('../world/world.ts');
    }
  });

  it('keep Svelte, the screens and the player’s storage out of the world', () => {
    for (const { file, spec } of all('world')) {
      expect(spec, file).not.toMatch(/^svelte\b|\/ui\/|^@tanpk-games\/platform/);
      expect(read(file), file).not.toMatch(/localStorage|ctx\.storage/);
    }
  });

  it('load the world on demand, so the title never waits for it', () => {
    const session = read('ui/session.svelte.ts');
    expect(session).toMatch(/await import\('\.\.\/world\/world\.ts'\)/);
    for (const [, from] of session.matchAll(/^import (?!type\b)[^;]*?from '([^']+)'/gm)) {
      expect(from).not.toContain('/world/');
    }
  });
});
