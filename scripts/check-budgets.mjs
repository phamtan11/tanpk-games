#!/usr/bin/env node
/**
 * Checks the performance budgets in docs/technical-architecture.md §6 against the builds.
 *
 * For every page it measures the JavaScript the page loads: inline scripts, external scripts
 * and the modules they import statically, gzipped. Then:
 * - The home page must stay under 30 KB.
 * - Each game chunk, with the modules it imports statically, must stay under 120 KB.
 * - No page may load game code up front. Every game's entry is src/game.ts, which Vite emits
 *   as _astro/game.<hash>.js; play pages import it dynamically, after the title card paints.
 * - The production build must not contain the e2e fixture game, or a private game
 *   (apps/portal/src/registry.ts, privateGames).
 * - No stylesheet or script may inline a font as a data: URL. The CSP (public/_headers) has
 *   font-src 'self', so an inlined font is blocked on the live site. `astro preview` doesn't
 *   send the header, so the e2e tests can't see it.
 * Cloudflare's Web Analytics beacon is injected at the edge, so it isn't in the build or the count.
 *
 * Usage: node scripts/check-budgets.mjs [dist] [--e2e dist-e2e]
 * (run `pnpm build`, and `pnpm build:e2e` for --e2e, first)
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const HOME_JS_BUDGET = 30 * 1024;
const GAME_JS_BUDGET = 120 * 1024;
const GAME_CHUNK = /[\\/]_astro[\\/]game\.[\w-]+\.js$/;
const FIXTURE_ID = 'fixture-game';
/** The ids of apps/portal/src/registry.ts's privateGames. */
const PRIVATE_IDS = ['poker'];

const args = process.argv.slice(2);
const e2eAt = args.indexOf('--e2e');
const e2eDir = e2eAt === -1 ? undefined : args.splice(e2eAt, 2)[1];
const builds = [{ dir: resolve(args[0] ?? 'apps/portal/dist'), production: true }];
if (e2eDir) builds.push({ dir: resolve(e2eDir), production: false });

const gz = (text) => gzipSync(text).length;
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const failures = [];

function files(dir, keep) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path, keep);
    return keep(path) ? [path] : [];
  });
}

/** A module's static imports, as files in the build. Dynamic imports load later, on demand. */
function staticImports(dist, file, seen) {
  if (seen.has(file) || !existsSync(file)) return;
  seen.add(file);
  const code = readFileSync(file, 'utf8');
  for (const [, spec] of code.matchAll(
    /(?:^|[;\s}])import\s*(?:[^'"()]*?from\s*)?["']([^"']+)["']/g,
  )) {
    const target = spec.startsWith('/') ? join(dist, spec) : resolve(dirname(file), spec);
    staticImports(dist, target, seen);
  }
}

function pageJs(dist, htmlPath) {
  const html = readFileSync(htmlPath, 'utf8');
  let inline = 0;
  const loaded = new Set();
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type=["']?application\/(ld\+)?json/.test(attrs)) continue;
    const src = attrs.match(/\bsrc=["']?([^"'\s>]+)/)?.[1];
    if (src) {
      if (/^https?:/.test(src)) throw new Error(`${htmlPath} loads a third-party script: ${src}`);
      staticImports(dist, join(dist, src), loaded);
    } else {
      inline += gz(body);
    }
  }
  let external = 0;
  for (const file of loaded) external += gz(readFileSync(file));
  return { inline, external, total: inline + external, loaded: [...loaded] };
}

function check({ dir, production }) {
  const name = relative(process.cwd(), dir) || dir;
  if (!existsSync(join(dir, 'index.html'))) {
    failures.push(`No build in ${name}. Run \`pnpm build\` or \`pnpm build:e2e\` first.`);
    return;
  }

  const rows = files(dir, (path) => path.endsWith('.html') && !path.includes('/_astro/'))
    .map((path) => ({
      page: '/' + relative(dir, path).replace(/index\.html$/, ''),
      ...pageJs(dir, path),
    }))
    .sort((a, b) => b.total - a.total);

  console.log(`\n${name}: JavaScript per page, gzipped`);
  for (const row of rows) console.log(`  ${kb(row.total).padStart(9)}  ${row.page}`);

  const home = rows.find((row) => row.page === '/');
  if (!home) failures.push(`${name}: no home page`);
  else if (home.total > HOME_JS_BUDGET) {
    failures.push(`${name}: home page JavaScript is ${kb(home.total)}, over ${kb(HOME_JS_BUDGET)}`);
  } else console.log(`Home page JavaScript: ${kb(home.total)} of ${kb(HOME_JS_BUDGET)}.`);

  for (const row of rows) {
    const games = row.loaded.filter((file) => GAME_CHUNK.test(file));
    if (games.length > 0) {
      const chunks = games.map((file) => relative(dir, file)).join(', ');
      failures.push(`${name}: ${row.page} loads game code up front (${chunks})`);
    }
  }

  const chunks = files(join(dir, '_astro'), (path) => GAME_CHUNK.test(path));
  const playPages = rows.filter((row) => row.page.endsWith('/play/'));
  console.log(`Game chunks: ${chunks.length}, loaded on demand by ${playPages.length} play pages.`);
  for (const chunk of chunks) {
    const loaded = new Set();
    staticImports(dir, chunk, loaded);
    let size = 0;
    for (const file of loaded) size += gz(readFileSync(file));
    const label = relative(dir, chunk);
    if (size > GAME_JS_BUDGET) {
      failures.push(
        `${name}: ${label} is ${kb(size)} with its imports, over ${kb(GAME_JS_BUDGET)}`,
      );
    } else
      console.log(
        `  ${kb(size).padStart(9)}  ${label}, with its imports (budget ${kb(GAME_JS_BUDGET)})`,
      );
  }
  if (playPages.length > 0 && chunks.length === 0) {
    failures.push(`${name}: play pages exist but no _astro/game.*.js chunk was found`);
  }

  const inlined = files(dir, (path) => /\.(js|css)$/.test(path)).filter((path) =>
    /data:(font|application\/(x-)?font)/.test(readFileSync(path, 'utf8')),
  );
  for (const path of inlined) {
    failures.push(`${name}: ${relative(dir, path)} inlines a font, which the CSP blocks`);
  }

  if (production) {
    const leaks = files(dir, (path) => /\.(html|js|css|json|txt|xml)$/.test(path)).filter((path) =>
      readFileSync(path, 'utf8').includes(FIXTURE_ID),
    );
    for (const path of leaks) {
      failures.push(`${name}: the test fixture game is in ${relative(dir, path)}`);
    }
    if (leaks.length === 0) console.log('No test fixtures in the production build.');
    for (const id of PRIVATE_IDS) {
      const found = files(dir, (path) => /\.(html|js|css|json|txt|xml|png)$/.test(path)).filter(
        (path) =>
          path.includes(id) || (!path.endsWith('.png') && readFileSync(path, 'utf8').includes(id)),
      );
      for (const path of found) {
        failures.push(`${name}: the private game ${id} is in ${relative(dir, path)}`);
      }
      if (found.length === 0) console.log(`No trace of the private game ${id}.`);
    }
  } else if (playPages.length === 0) {
    failures.push(`${name}: the e2e build has no play pages; is TANPK_E2E=1 set?`);
  }
}

for (const build of builds) check(build);

if (failures.length > 0) {
  console.error(`\n${failures.map((failure) => `✗ ${failure}`).join('\n')}`);
  process.exit(1);
}
console.log('\nWithin budget.');
