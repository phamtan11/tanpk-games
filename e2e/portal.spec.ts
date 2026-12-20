import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pages = [
  '/',
  '/games/',
  '/games/english/',
  '/games/english/vocabulary-challenge/',
  '/games/management/engineering-manager-simulator/',
  '/shelf/',
  '/about/',
  '/privacy/',
  '/no-such-page/',
];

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

test.describe('layout stability', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Layout shift entries: Chromium only');

  for (const path of ['/', '/games/', '/games/?category=english', '/games/english/']) {
    test(`${path} does not shift as it loads`, async ({ page }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const shift = await page.evaluate(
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
      expect(shift).toBeLessThan(0.05);
    });
  }
});
