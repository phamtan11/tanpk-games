/**
 * The play shell and platform contract, through the fixture game (e2e/fixtures/fixture-game),
 * on the e2e build. The production build has no play pages yet.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createRng } from '../packages/platform/src/rng.ts';
import { FIXTURE_DETAIL, FIXTURE_PLAY, FIXTURE_URL, PRODUCTION_PORT } from './servers.ts';

test.use({ baseURL: FIXTURE_URL });

const GAME_CHUNK = /\/_astro\/game\.[\w-]+\.js$/;
const SAVE_KEY = 'tanpk-play:game:fixture-game';

const game = (page: Page) => page.locator('[data-fixture]');
const clicks = (page: Page) => page.locator('[data-clicks]');
const ticks = (page: Page) => page.locator('[data-ticks]');
const menu = (page: Page) => page.getByRole('dialog', { name: 'Paused' });

function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help}`);
}

/** What a hidden tab or a locked phone looks like to the page. */
async function setVisibility(page: Page, state: 'hidden' | 'visible') {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
}

async function open(page: Page) {
  await page.goto(FIXTURE_PLAY);
  await expect(game(page)).toHaveAttribute('data-state', 'running');
}

test('the fixture game mounts inside the shell, without errors', async ({ page }) => {
  const errors = consoleErrors(page);
  await open(page);

  await expect(page).toHaveTitle('Play Fixture game: TANPK Play');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fixture game');
  await expect(page.locator('[data-title-card]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'true');
  // The seeded generator gives the same number in the browser as in Node.
  await expect(page.locator('[data-rng]')).toHaveText(
    String(createRng('fixture-game').int(1, 1000)),
  );
  await expect(ticks(page)).not.toHaveText('0');

  expect(await axe(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('hiding the tab pauses the game until the player resumes', async ({ page }) => {
  await open(page);
  await setVisibility(page, 'hidden');

  await expect(game(page)).toHaveAttribute('data-state', 'paused');
  const stopped = await ticks(page).textContent();
  await page.waitForTimeout(500);
  await expect(ticks(page)).toHaveText(stopped ?? '');

  // Coming back doesn't resume by itself: the pause menu waits for the player.
  await setVisibility(page, 'visible');
  await expect(menu(page)).toBeVisible();
  await expect(menu(page)).toContainText('The game paused while you were away.');
  expect(await axe(page)).toEqual([]);

  await menu(page).getByRole('button', { name: 'Resume' }).click();
  await expect(menu(page)).toBeHidden();
  await expect(game(page)).toHaveAttribute('data-state', 'running');
});

test('the pause button opens the menu, and Escape resumes', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(menu(page)).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-state', 'paused');
  await expect(menu(page).getByRole('button', { name: 'Resume' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(game(page)).toHaveAttribute('data-state', 'running');
});

test('a reload restores the saved game', async ({ page }) => {
  await open(page);
  const add = page.getByRole('button', { name: 'Add one' });
  await add.click();
  await add.click();
  await add.click();
  await expect(clicks(page)).toHaveText('3');

  await page.reload();
  await expect(game(page)).toHaveAttribute('data-state', 'running');
  await expect(clicks(page)).toHaveText('3');
});

test('saved data from an older version is migrated', async ({ page }) => {
  // Written from the detail page: a play page saves its own state when it's left.
  await page.goto(FIXTURE_DETAIL);
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({ v: 1, data: { count: 7 }, updatedAt: '' }));
  }, SAVE_KEY);

  await open(page);
  await expect(clicks(page)).toHaveText('7');
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? ''), SAVE_KEY);
  expect(saved.v).toBe(2);
});

test('Back returns to the detail page, and so does the game’s own exit', async ({ page }) => {
  await open(page);
  await page.getByRole('link', { name: 'Back to Fixture game' }).click();
  await expect(page).toHaveURL(FIXTURE_DETAIL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fixture game');

  await page.getByRole('link', { name: 'Play Fixture game' }).click();
  await expect(game(page)).toHaveAttribute('data-state', 'running');
  await page.getByRole('button', { name: 'Exit' }).click();
  await expect(page).toHaveURL(FIXTURE_DETAIL);
});

test('the sound switch reaches the game and is remembered', async ({ page }) => {
  await open(page);
  const sound = page.getByRole('banner').getByRole('button', { name: 'Sound' });
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-sound]')).toHaveText('off');

  await page.reload();
  await expect(page.locator('[data-sound]')).toHaveText('off');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(menu(page).getByRole('button', { name: 'Sound' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('a reported result shows on Your shelf', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Add one' }).click();
  await page.getByRole('button', { name: 'Add one' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();

  await page.goto('/shelf/');
  await expect(page.getByText('Nothing here yet.')).toBeHidden();
  const entry = page.getByRole('listitem').filter({ hasText: 'Fixture game' });
  await expect(entry.getByRole('link', { name: 'Fixture game' })).toHaveAttribute(
    'href',
    FIXTURE_DETAIL,
  );
  await expect(entry).toContainText('Today');
  await expect(entry).toContainText('Once');
  await expect(entry).toContainText('2 clicks');
  await expect(entry.getByRole('link', { name: 'Play again' })).toHaveAttribute(
    'href',
    FIXTURE_PLAY,
  );
  expect(await axe(page)).toEqual([]);
});

test('a game that fails to load says so, and Try again loads it', async ({ page }) => {
  await page.route(GAME_CHUNK, (route) => route.abort());
  await page.goto(FIXTURE_PLAY);
  const heading = page.getByRole('heading', { name: 'This game failed to load.' });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeDisabled();

  await page.unroute(GAME_CHUNK);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(game(page)).toHaveAttribute('data-state', 'running');
  await expect(heading).toBeHidden();
});

test('a browser that can’t save shows one notice and keeps playing', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
  });
  await open(page);
  await expect(page.locator('[data-storage-notice]')).toHaveText(
    "Progress can't be saved in this browser.",
  );
  await page.getByRole('button', { name: 'Add one' }).click();
  await expect(clicks(page)).toHaveText('1');
});

test('the fixture and workshop play pages are not in the production build', async ({ request }) => {
  const production = `http://localhost:${PRODUCTION_PORT}`;
  for (const path of [FIXTURE_DETAIL, FIXTURE_PLAY, '/games/english/vocabulary-challenge/play/']) {
    expect((await request.get(production + path)).status(), path).toBe(404);
  }
});
