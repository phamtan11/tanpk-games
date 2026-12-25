#!/usr/bin/env node
/**
 * Checks the performance budgets in docs/technical-architecture.md §6 against the builds.
 *
 * For every page it measures the JavaScript the page loads: inline scripts, external scripts
 * and the modules they import statically, gzipped. Then:
 * - The home page must stay under 30 KB.
 * - Each game must stay under 120 KB: its chunk, the modules it imports, and whatever they load
 *   on demand. A 3D game has a budget of its own (GAME_BUDGETS), and one for its asset files.
 * - No page may load game code up front. Every game's entry is src/game.ts, which Vite emits
 *   as _astro/game.<hash>.js; play pages import it dynamically, after the title card paints.
 * - The production build must not contain the e2e fixture game, or a private game
 *   (apps/portal/src/registry.ts, privateGames).
 * - A game that's only on previews (registry.ts, `tryout: 'previews'`) has a detail page in the
 *   production build, but no play page and no code.
 * - No stylesheet or script may inline a font as a data: URL. The CSP (public/_headers) has
 *   font-src 'self', so an inlined font is blocked on the live site. `astro preview` doesn't
 *   send the header, so the e2e tests can't see it.
 * Cloudflare's Web Analytics beacon is injected at the edge, so it isn't in the build or the count.
 *
 * Usage: node scripts/check-budgets.mjs [dist] [--e2e dist-e2e]
 * (run `pnpm build`, and `pnpm build:e2e` for --e2e, first)
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const HOME_JS_BUDGET = 30 * 1024;
const MB = 1024 * 1024;
/** What a game may load, by its id. Every other game has GAME_BUDGET. */
const GAME_BUDGETS = {
  // Three.js alone is about 130 KB (docs/inner-journey/technical-spec.md, "Performance budgets").
  'inner-journey': { js: 300 * 1024, assets: 15 * MB },
};
const GAME_BUDGET = { js: 120 * 1024, assets: 2 * MB };
const GAME_CHUNK = /[\\/]_astro[\\/]game\.[\w-]+\.js$/;
/** How the play page's script names a game and loads it: `poker`,()=>…import(`./game.x.js`). */
const LOADER = /["'`]([a-z0-9-]+)["'`],\(\)=>[^"'`]*?import\(["'`]\.\/(game\.[\w-]+\.js)["'`]\)/g;
/** Files a game's code asks for by address: models, pictures and recordings. Fonts come by CSS. */
const ASSET = /[\w-]+(?:\.[\w-]+)*\.(?:glb|gltf|bin|webp|avif|png|jpe?g|m4a|mp3|ogg|wav)\b/g;
const FIXTURE_ID = 'fixture-game';
/** The ids of apps/portal/src/registry.ts's privateGames. */
const PRIVATE_IDS = ['poker'];
/** The ids of the games marked `tryout: 'previews'` in apps/portal/src/registry.ts. */
const PREVIEW_IDS = ['inner-journey'];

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

const STATIC_IMPORT = /(?:^|[;\s}])import\s*(?:[^'"()]*?from\s*)?["']([^"']+)["']/g;
const DYNAMIC_IMPORT = /\bimport\(\s*["'`]([^"'`]+)["'`]\s*\)/g;

/**
 * A module and what it imports, as files in the build, added to `seen`. With `onDemand`, also
 * what those modules load later, except the ones it says no to.
 */
function imports(dist, file, seen, onDemand = () => false) {
  if (seen.has(file) || !existsSync(file)) return;
  seen.add(file);
  const code = readFileSync(file, 'utf8');
  const found = [...code.matchAll(STATIC_IMPORT)];
  if (onDemand(file)) found.push(...code.matchAll(DYNAMIC_IMPORT));
  for (const [, spec] of found) {
    const target = spec.startsWith('/') ? join(dist, spec) : resolve(dirname(file), spec);
    imports(dist, target, seen, onDemand);
  }
}

/** Which game each game chunk belongs to, from the play page's script. */
function gameIds(dist) {
  const ids = new Map();
  for (const file of files(join(dist, '_astro'), (path) => path.endsWith('.js'))) {
    for (const [, id, chunk] of readFileSync(file, 'utf8').matchAll(LOADER)) ids.set(chunk, id);
  }
  return ids;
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
      imports(dist, join(dist, src), loaded);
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
  const ids = gameIds(dir);
  // A game that loads code on demand shares Vite's helper for it with the play page's script,
  // which also knows the way to every other game: that way isn't the game's own.
  const shell = new Set(playPages.flatMap((row) => row.loaded));
  for (const chunk of chunks) {
    const id = ids.get(basename(chunk));
    if (!id) {
      failures.push(`${name}: no loader names ${relative(dir, chunk)}, so its budget is unknown`);
      continue;
    }
    const budget = GAME_BUDGETS[id] ?? GAME_BUDGET;
    const loaded = new Set();
    imports(dir, chunk, loaded, (file) => !shell.has(file));
    let js = 0;
    const assets = new Set();
    for (const file of loaded) {
      const code = readFileSync(file, 'utf8');
      js += gz(code);
      for (const [asset] of code.matchAll(ASSET)) {
        const path = join(dir, '_astro', asset);
        if (existsSync(path)) assets.add(path);
      }
    }
    let size = 0;
    for (const path of assets) size += statSync(path).size;
    console.log(`  ${kb(js).padStart(9)}  ${id}, everything it loads (budget ${kb(budget.js)})`);
    if (assets.size > 0) {
      console.log(
        `  ${kb(size).padStart(9)}  in its ${assets.size} files (budget ${kb(budget.assets)})`,
      );
    }
    if (js > budget.js) {
      failures.push(`${name}: ${id} loads ${kb(js)} of JavaScript, over ${kb(budget.js)}`);
    }
    if (size > budget.assets) {
      failures.push(`${name}: ${id} loads ${kb(size)} of files, over ${kb(budget.assets)}`);
    }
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
    for (const id of PREVIEW_IDS) {
      const found = [
        ...files(dir, (path) => path.endsWith('.js') && readFileSync(path, 'utf8').includes(id)),
        ...playPages.filter((row) => row.page.includes(id)).map((row) => join(dir, row.page)),
      ];
      for (const path of found) {
        failures.push(`${name}: ${id} is for previews only, but is in ${relative(dir, path)}`);
      }
      if (found.length === 0) console.log(`No play page or code of ${id}, which is for previews.`);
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
