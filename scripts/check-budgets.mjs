#!/usr/bin/env node
/**
 * Checks the performance budgets in docs/technical-architecture.md §6 against the build.
 *
 * For every page it measures the JavaScript the page loads: inline scripts, external scripts
 * and the modules they import statically, gzipped. The home page must stay under 30 KB.
 * Cloudflare's Web Analytics beacon is injected at the edge, so it isn't in the build or the count.
 *
 * Usage: node scripts/check-budgets.mjs [dist directory]   (run `pnpm build` first)
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = resolve(process.argv[2] ?? 'apps/portal/dist');
const HOME_JS_BUDGET = 30 * 1024;

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`No build in ${dist}. Run \`pnpm build\` first.`);
  process.exit(1);
}

const gz = (text) => gzipSync(text).length;
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '_astro' ? [] : htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

/** A module's static imports, as files in the build. Dynamic imports load later, on demand. */
function staticImports(file, seen) {
  if (seen.has(file) || !existsSync(file)) return;
  seen.add(file);
  const code = readFileSync(file, 'utf8');
  for (const [, spec] of code.matchAll(
    /(?:^|[;\s}])import\s*(?:[^'"()]*?from\s*)?["']([^"']+)["']/g,
  )) {
    const target = spec.startsWith('/') ? join(dist, spec) : resolve(dirname(file), spec);
    staticImports(target, seen);
  }
}

function pageJs(htmlPath) {
  const html = readFileSync(htmlPath, 'utf8');
  let inline = 0;
  const files = new Set();
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type=["']?application\/(ld\+)?json/.test(attrs)) continue;
    const src = attrs.match(/\bsrc=["']?([^"'\s>]+)/)?.[1];
    if (src) {
      if (/^https?:/.test(src)) throw new Error(`${htmlPath} loads a third-party script: ${src}`);
      staticImports(join(dist, src), files);
    } else {
      inline += gz(body);
    }
  }
  let external = 0;
  for (const file of files) external += gz(readFileSync(file));
  return { inline, external, total: inline + external };
}

const rows = htmlFiles(dist)
  .map((path) => ({
    page: '/' + relative(dist, path).replace(/index\.html$/, ''),
    ...pageJs(path),
  }))
  .sort((a, b) => b.total - a.total);

console.log('JavaScript per page, gzipped:');
for (const row of rows) console.log(`  ${kb(row.total).padStart(9)}  ${row.page}`);

const home = rows.find((row) => row.page === '/');
if (!home) throw new Error('No home page in the build');
if (home.total > HOME_JS_BUDGET) {
  console.error(
    `\nHome page JavaScript is ${kb(home.total)}, over the ${kb(HOME_JS_BUDGET)} budget.`,
  );
  process.exit(1);
}
console.log(`\nHome page JavaScript: ${kb(home.total)} of ${kb(HOME_JS_BUDGET)}. Within budget.`);
