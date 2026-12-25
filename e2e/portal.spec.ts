import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';
import { TEXT_SPACING, textCutOff, textSpills } from './layout.ts';

// Every page of the production build, play pages included, so a new page is checked without
// a change here. And a missing page, for the 404.
const dist = fileURLToPath(new URL('../apps/portal/dist/', import.meta.url));
const pages = [
  ...readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter((file) => file === 'index.html' || file.endsWith('/index.html'))
    .map((file) => `/${file.slice(0, -'index.html'.length)}`)
    .sort(),
  '/no-such-page/',
];
if (pages.length < 10) {
  throw new Error(`Only ${pages.length} pages in ${dist}: run pnpm build first`);
}

for (const path of pages) {
  test(`${path} has no axe violations and no console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    // The 404 page logs its own 404 response; nothing else may log an error.
    expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
  });
}

test('the header links to the three destinations and marks the current one', async ({ page }) => {
  await page.goto('/games/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'All games' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await nav.getByRole('link', { name: 'Your shelf' }).click();
  await expect(page).toHaveURL(/\/shelf\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your shelf');
});

test('every game on the shelf has a detail page and appears on its category page', async ({
  page,
}) => {
  await page.goto('/games/');
  const links = page.locator('[data-games] a.cover');
  const count = await links.count();
  expect(count).toBeGreaterThanOrEqual(5);
  const games = await links.evaluateAll((els) =>
    els.map((el) => ({ title: el.textContent?.trim() ?? '', href: el.getAttribute('href') ?? '' })),
  );

  for (const game of games) {
    const response = await page.goto(game.href);
    expect(response?.status(), game.href).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(game.title);
    await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible();

    const categoryHref = game.href.split('/').slice(0, 3).join('/') + '/';
    await page.goto(categoryHref);
    await expect(page.getByRole('link', { name: game.title, exact: true })).toBeVisible();
  }
});

test('the category tiles fill every row of the home page', async ({ page }) => {
  await page.goto('/');
  const tiles = page.locator('#categories .tile');
  await expect(tiles).toHaveCount(5);
  for (const width of [320, 390, 720, 1080, 1100, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const { left, right, rows } = await tiles.evaluateAll((els) => {
      const boxes = els.map((el) => el.getBoundingClientRect());
      const rows = new Map<number, { left: number; right: number }>();
      for (const box of boxes) {
        const row = rows.get(Math.round(box.top)) ?? { left: Infinity, right: 0 };
        rows.set(Math.round(box.top), {
          left: Math.min(row.left, box.left),
          right: Math.max(row.right, box.right),
        });
      }
      const grid = els[0]!.parentElement!.getBoundingClientRect();
      return { left: grid.left, right: grid.right, rows: [...rows.values()] };
    });
    for (const row of rows) {
      expect(row.left, `at ${width}px`).toBeCloseTo(left, 0);
      expect(row.right, `at ${width}px`).toBeCloseTo(right, 0);
    }
  }
});

test('filters narrow the list, update the URL, and clear', async ({ page }) => {
  await page.goto('/games/');
  const items = page.locator('[data-games] > li');
  const total = await items.count();

  await page.getByLabel('Category').selectOption('english');
  await expect(page).toHaveURL(/category=english/);
  await expect(page.locator('[data-games] > li:visible')).toHaveCount(2);
  await expect(page.locator('[data-count]')).toHaveText(`Showing 2 of ${total} games`);

  await page.getByLabel('Difficulty').selectOption('3');
  await expect(page.locator('[data-empty]')).toBeVisible();

  await page.locator('[data-empty]').getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('[data-games] > li:visible')).toHaveCount(total);
  await expect(page).toHaveURL(/\/games\/$/);
});

test('filters start from the URL', async ({ page }) => {
  await page.goto('/games/?length=short');
  await expect(page.getByLabel('Playtime')).toHaveValue('short');
  const shown = await page.locator('[data-games] > li:visible').count();
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThan(await page.locator('[data-games] > li').count());
});

test('the hero teaser plays by keyboard', async ({ page }) => {
  await page.goto('/');
  const first = page.getByRole('button', { name: /Book a 1:1 with her today/ });
  await first.focus();
  await page.keyboard.press('Enter');

  const result = page.locator('[data-result]:visible');
  await expect(result).toBeFocused();
  await expect(result).toContainText('Trust +2');
  await expect(result).toContainText("Coach's note:");
  await expect(first).toBeHidden();

  await page.getByRole('button', { name: 'Try another choice' }).click();
  await expect(first).toBeFocused();
  await expect(page.locator('[data-result]:visible')).toHaveCount(0);
});

test('Vietnamese renders in both typefaces without fallback glyphs', async ({ page }) => {
  await page.goto('/');
  const loaded = await page.evaluate(async () => {
    // Only letters outside the Latin subsets (U+1EA0–U+1EF9), so a face that covers
    // them must be the Vietnamese subset: "giảm thiểu rủi ro" without the plain letters.
    const sample = 'ảểủ';
    const display = await document.fonts.load('900 48px "Anybody Variable"', sample);
    const text = await document.fonts.load('400 16px "Be Vietnam Pro"', sample);
    return {
      display: display.length,
      text: text.length,
      displayOk: document.fonts.check('900 48px "Anybody Variable"', sample),
      textOk: document.fonts.check('400 16px "Be Vietnam Pro"', sample),
    };
  });
  // load() returns the faces whose unicode-range covers the sample, so a non-empty result
  // means each family ships a Vietnamese subset; check() confirms they finished loading.
  expect(loaded.display).toBeGreaterThan(0);
  expect(loaded.text).toBeGreaterThan(0);
  expect(loaded.displayOk).toBe(true);
  expect(loaded.textOk).toBe(true);
});

/** The layout shift so far, not counting shifts after input. */
function layoutShift(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          let total = 0;
          for (const entry of list.getEntries() as (PerformanceEntry & {
            value: number;
            hadRecentInput: boolean;
          })[]) {
            if (!entry.hadRecentInput) total += entry.value;
          }
          resolve(total);
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => resolve(0), 1000);
      }),
  );
}

test.describe('layout stability', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Layout shift entries: Chromium only');

  for (const path of ['/', '/games/', '/games/?category=english', '/games/english/']) {
    test(`${path} does not shift as it loads`, async ({ page }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      expect(await layoutShift(page)).toBeLessThan(0.05);
    });
  }

  test('/shelf/ with progress saved does not shift as its list appears', async ({ page }) => {
    await page.addInitScript((lastPlayed) => {
      const games = {
        'vocabulary-challenge': { lastPlayed, completions: 2, best: 1880, lastResult: '9 of 10' },
        'em-simulator': { lastPlayed, completions: 0, lastResult: 'Week 2 of 3, Mentor mode' },
      };
      localStorage.setItem('tanpk-play:shelf', JSON.stringify({ v: 1, games }));
    }, new Date().toISOString());
    // A phone, as Lighthouse emulates one, on a slow network: the page paints before the
    // shelf's script arrives.
    await page.setViewportSize({ width: 412, height: 823 });
    await page.route('**/_astro/shelf*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.continue();
    });
    await page.goto('/shelf/');
    await expect(page.getByRole('listitem').filter({ hasText: 'Week 2 of 3' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await layoutShift(page)).toBeLessThan(0.05);
  });
});

test.describe('small screens and wider text spacing', () => {
  test.use({ bypassCSP: true }); // to add the reader's style sheet

  for (const path of pages) {
    test(`${path} fits 320px and keeps its text with wider spacing`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      // A play page: the game's first screen, once it has replaced the loading card.
      if (path.endsWith('/play/')) await expect(page.locator('[data-title-card]')).toBeHidden();
      await page.evaluate(() => document.fonts.ready);
      const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(pageWidth, 'scrolls sideways').toBeLessThanOrEqual(320);
      expect(await textSpills(page), 'runs out of its box').toEqual([]);
      expect(await textCutOff(page), 'cut off').toEqual([]);

      await page.addStyleTag({ content: TEXT_SPACING });
      // 720px and 1090px: two and three category tiles a row, where a name has the least room.
      for (const width of [320, 720, 1090]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await textCutOff(page), `cut off with wider spacing at ${width}px`).toEqual([]);
      }
    });
  }

  test('the loading card of a play page fits 320px', async ({ page }) => {
    // The game's code never arrives, so the card stays: the longest title on a slow network.
    const held: Route[] = [];
    await page.route(/\/_astro\/game\.[\w-]+\.js$/, (route) => void held.push(route));
    await page.setViewportSize({ width: 320, height: 640 });
    // WebKit holds the load event, and so document.fonts.ready, for the game's code too.
    await page.goto('/games/management/engineering-manager-simulator/play/', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('[data-title-card]')).toBeVisible();
    await page.evaluate(async () => {
      const loading: Promise<FontFace>[] = [];
      document.fonts.forEach((font) => {
        if (font.status === 'loading') loading.push(font.loaded);
      });
      await Promise.all(loading);
    });
    expect(await textSpills(page), 'runs out of its box').toEqual([]);
    expect(await textCutOff(page), 'cut off').toEqual([]);
    await Promise.all(held.map((route) => route.abort()));
  });
});
