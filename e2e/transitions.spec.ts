import { expect, test, type Page } from '@playwright/test';

/**
 * Page transitions are the browser's own cross-document view transitions. These tests record,
 * on each new page, whether a transition ran and which named parts animated.
 */
declare global {
  interface Window {
    transitionLog?: { ran: boolean; groups: string[] };
  }
}

async function recordTransitions(page: Page) {
  await page.addInitScript(() => {
    window.addEventListener('pagereveal', (event) => {
      const transition = event.viewTransition;
      const log = { ran: Boolean(transition), groups: [] as string[] };
      window.transitionLog = log;
      transition?.ready
        .then(() => {
          log.groups = document
            .getAnimations()
            .map((animation) => (animation.effect as KeyframeEffect | null)?.pseudoElement ?? '')
            .filter((name) => name.startsWith('::view-transition-group'));
        })
        .catch(() => undefined);
    });
  });
}

const log = (page: Page) => page.evaluate(() => window.transitionLog);
const ART = '::view-transition-group(game-art)';

test.describe('page transitions', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Cross-document view transitions are checked in Chromium',
  );

  test('box art morphs into the detail page and back', async ({ page }) => {
    await recordTransitions(page);
    await page.goto('/games/');
    await page.getByRole('link', { name: 'Vocabulary Challenge', exact: true }).click();
    await expect(page).toHaveURL(/\/vocabulary-challenge\/$/);
    await expect.poll(async () => (await log(page))?.groups ?? []).toContain(ART);

    await page.goBack();
    await expect(page).toHaveURL(/\/games\/$/);
    await expect.poll(async () => (await log(page))?.groups ?? []).toContain(ART);
  });

  test('a box on a detail page morphs into the next detail page', async ({ page }) => {
    await recordTransitions(page);
    await page.goto('/games/english/vocabulary-challenge/');
    await page.getByRole('link', { name: 'Meeting English', exact: true }).click();
    await expect(page).toHaveURL(/\/meeting-english\/$/);
    // Two elements with the same name would cancel the transition, and no group would animate.
    await expect.poll(async () => (await log(page))?.groups ?? []).toContain(ART);
  });

  test('the header stays in place', async ({ page }) => {
    await recordTransitions(page);
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'All games' })
      .click();
    await expect(page).toHaveURL(/\/games\/$/);
    await expect
      .poll(async () => (await log(page))?.groups ?? [])
      .toContain('::view-transition-group(site-header)');
  });

  test('reduced motion turns transitions off', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await recordTransitions(page);
    await page.goto('/games/');
    await page.getByRole('link', { name: 'Vocabulary Challenge', exact: true }).click();
    await expect(page).toHaveURL(/\/vocabulary-challenge\/$/);
    await expect.poll(async () => (await log(page))?.ran).toBe(false);
  });
});
