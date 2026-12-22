#!/usr/bin/env node
/**
 * Lighthouse quality gate (docs/technical-architecture.md §6), mobile settings.
 *
 * Serves the build the way Cloudflare does (trailing-slash pages, 404.html, the `/*` headers
 * from public/_headers), then runs Lighthouse in Playwright's Chromium. Each page must score
 * at least 95 for performance, accessibility and best practices, and 100 for SEO.
 *
 * Each page runs three times and the median score counts, as Lighthouse recommends: a single
 * run can dip when the machine is busy.
 *
 * Usage: node scripts/lighthouse.mjs   (run `pnpm build` first)
 * Reports: lighthouse-report/<page>.html
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';

const dist = resolve('apps/portal/dist');
const reportDir = resolve('lighthouse-report');
const PAGES = ['/', '/games/', '/games/english/vocabulary-challenge/', '/shelf/'];
const MINIMUM = { performance: 95, accessibility: 95, 'best-practices': 95, seo: 100 };
const DEBUG_PORT = 9333;
const RUNS = 3;

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

if (!existsSync(join(dist, 'index.html'))) {
  console.error('No build in apps/portal/dist. Run `pnpm build` first.');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

/** The headers of the `/*` block in _headers, which apply to every response. */
function siteHeaders() {
  const lines = readFileSync(join(dist, '_headers'), 'utf8').split('\n');
  const headers = {};
  let inBlock = false;
  for (const line of lines) {
    if (/^\S/.test(line)) inBlock = line.trim() === '/*';
    else if (inBlock && line.includes(':')) {
      const [name, ...value] = line.trim().split(':');
      headers[name] = value.join(':').trim();
    }
  }
  return headers;
}

function serve() {
  const headers = siteHeaders();
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname));
    let file = join(dist, path);
    if (file.startsWith(dist) && existsSync(file) && statSync(file).isDirectory()) {
      file = join(file, 'index.html');
    }
    const found = file.startsWith(dist) && existsSync(file) && statSync(file).isFile();
    const body = readFileSync(found ? file : join(dist, '404.html'));
    res.writeHead(found ? 200 : 404, {
      ...headers,
      'Content-Type': TYPES[extname(found ? file : '.html')] ?? 'application/octet-stream',
    });
    res.end(body);
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

const server = await serve();
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  channel: 'chromium',
  args: [`--remote-debugging-port=${DEBUG_PORT}`],
});

mkdirSync(reportDir, { recursive: true });
const failures = [];
try {
  for (const page of PAGES) {
    const runs = [];
    for (let run = 0; run < RUNS; run++) {
      const result = await lighthouse(
        origin + page,
        { port: DEBUG_PORT, output: 'html', logLevel: 'error' },
        undefined,
      );
      if (!result) throw new Error(`Lighthouse returned nothing for ${page}`);
      const score = (id) => Math.round((result.lhr.categories[id]?.score ?? 0) * 100);
      runs.push({
        report: result.report,
        scores: Object.fromEntries(Object.keys(MINIMUM).map((id) => [id, score(id)])),
      });
    }

    // Keep the report of the run with the median performance score.
    const medianPerformance = median(runs.map((run) => run.scores.performance));
    const kept = runs.find((run) => run.scores.performance === medianPerformance) ?? runs[0];
    const name = page === '/' ? 'home' : page.replace(/^\/|\/$/g, '').replaceAll('/', '_');
    writeFileSync(join(reportDir, `${name}.html`), kept.report);

    const summary = Object.entries(MINIMUM).map(([id, minimum]) => {
      const scores = runs.map((run) => run.scores[id]);
      const score = median(scores);
      if (score < minimum)
        failures.push(`${page} ${id}: ${score} (runs: ${scores.join(', ')}), needs ${minimum}`);
      return `${id} ${score}`;
    });
    console.log(`${page.padEnd(40)} ${summary.join(', ')}`);
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length > 0) {
  console.error(`\nBelow the Lighthouse minimum:\n  ${failures.join('\n  ')}`);
  console.error(`Reports: ${reportDir}`);
  process.exit(1);
}
console.log('\nAll pages meet the Lighthouse minimums.');
