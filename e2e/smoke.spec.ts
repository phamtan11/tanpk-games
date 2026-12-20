import { readFileSync } from 'node:fs';
import { expect, test, type ConsoleMessage } from '@playwright/test';

function collectErrors(page: import('@playwright/test').Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

test('home page shows the brand and tagline without errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');

  await expect(page).toHaveTitle(/TANPK Play/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Play. Learn. Think. Grow.');
  await expect(page.getByRole('link', { name: 'TANPK Play' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Vocabulary Challenge' })).toBeVisible();

  // CSP violations are reported as console errors, so this also guards the CSP.
  expect(errors).toEqual([]);
});

test('home page sets a CSP meta tag with hashes', async ({ page }) => {
  await page.goto('/');
  const csp = await page
    .locator('meta[http-equiv="content-security-policy"]')
    .getAttribute('content');
  expect(csp).toContain('script-src');
  expect(csp).toContain('style-src');
});

// Cloudflare injects the Web Analytics beacon on play.tanpk.id.vn. The <meta> policy and the
// _headers policy both apply, so each must allow it, or the beacon is blocked with a CSP error.
test('both CSPs allow the Cloudflare Web Analytics beacon', async ({ page }) => {
  const beaconHost = 'https://static.cloudflareinsights.com';
  const scriptSrc = (policy: string) =>
    policy
      .split(';')
      .map((d) => d.trim())
      .find((d) => d.startsWith('script-src '));

  await page.goto('/');
  const meta = await page
    .locator('meta[http-equiv="content-security-policy"]')
    .getAttribute('content');
  expect(scriptSrc(meta ?? '')).toContain(beaconHost);

  const headers = readFileSync(new URL('../apps/portal/public/_headers', import.meta.url), 'utf8');
  const header = headers.match(/Content-Security-Policy: (.+)/)?.[1] ?? '';
  expect(scriptSrc(header)).toContain(beaconHost);
  // The beacon reports to /cdn-cgi/rum on this origin.
  expect(header).toMatch(/connect-src 'self'/);
});

test('home page has no horizontal scroll at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('unknown pages return the 404 page', async ({ page }) => {
  const response = await page.goto('/no-such-page/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page isn't on the shelf.");
  await expect(page.getByRole('link', { name: 'Go to the TANPK Play home page' })).toBeVisible();
});
