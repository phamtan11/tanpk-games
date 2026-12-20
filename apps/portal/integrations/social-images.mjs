// @ts-check
/**
 * Renders the social images after the build (visual-design-system.md §6).
 *
 * src/pages/social/[id].astro builds one 1200 × 630 card page per game, plus 'site'. This
 * integration opens each card in Playwright's Chromium, saves it as dist/social/<id>.png, and
 * deletes the card page, so only the PNGs are deployed. Files are served straight from dist
 * through request routing: no server or port is needed.
 *
 * Needs Chromium from Playwright: `pnpm exec playwright install chromium`.
 */
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Requests to this origin are answered from dist; anything else is blocked. */
const ORIGIN = 'http://social-images.localhost';

/** @returns {import('astro').AstroIntegration} */
export default function socialImages() {
  return {
    name: 'tanpk:social-images',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const socialDir = join(root, 'social');
        if (!existsSync(socialDir)) return;
        const ids = readdirSync(socialDir, { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name);

        const { chromium } = await import('@playwright/test');
        let browser;
        try {
          browser = await chromium.launch();
        } catch (error) {
          throw new Error(
            'Social images need Chromium from Playwright. Run `pnpm exec playwright install chromium`.',
            { cause: error },
          );
        }

        try {
          const page = await browser.newPage({
            viewport: { width: 1200, height: 630 },
            deviceScaleFactor: 1,
            reducedMotion: 'reduce',
          });
          await page.route('**/*', async (route) => {
            const url = new URL(route.request().url());
            if (url.origin !== ORIGIN) return route.abort();
            const relative = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
            const file = join(root, relative, url.pathname.endsWith('/') ? 'index.html' : '');
            if (!file.startsWith(root) || !existsSync(file)) return route.fulfill({ status: 404 });
            return route.fulfill({ path: file });
          });

          for (const id of ids) {
            await page.goto(`${ORIGIN}/social/${id}/`, { waitUntil: 'load' });
            await page.evaluate(() => document.fonts.ready);
            await page.screenshot({ path: join(socialDir, `${id}.png`) });
            rmSync(join(socialDir, id), { recursive: true });
          }
        } finally {
          await browser.close();
        }
        logger.info(`Rendered ${ids.length} social images to /social/`);
      },
    },
  };
}
