import { expect, test } from '@playwright/test';

/** Width and height from a PNG's IHDR chunk. */
function pngSize(bytes: Buffer) {
  expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const pages = [
  { path: '/', image: '/social/site.png' },
  { path: '/games/', image: '/social/site.png' },
  { path: '/games/english/vocabulary-challenge/', image: '/social/vocabulary-challenge.png' },
  { path: '/games/management/engineering-manager-simulator/', image: '/social/em-simulator.png' },
  { path: '/games/strategy/release-planner/', image: '/social/release-planner.png' },
  { path: '/games/strategy/poker/', image: '/social/poker.png' },
];

test.describe('social images', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Build output: checked once');

  for (const { path, image } of pages) {
    test(`${path} links a 1200 × 630 PNG`, async ({ page, request }) => {
      await page.goto(path);
      const og = (property: string) =>
        page.locator(`meta[property="${property}"]`).getAttribute('content');

      const url = new URL((await og('og:image')) ?? '');
      expect(url.origin).toBe('https://play.tanpk.id.vn');
      expect(url.pathname).toBe(image);
      expect(await og('og:image:width')).toBe('1200');
      expect(await og('og:image:height')).toBe('630');
      expect((await og('og:image:alt'))?.length).toBeGreaterThan(10);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      );

      const response = await request.get(url.pathname);
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('image/png');
      expect(pngSize(await response.body())).toEqual({ width: 1200, height: 630 });
    });
  }

  test('the card pages used to render the images are not deployed', async ({ request }) => {
    for (const id of ['site', 'vocabulary-challenge']) {
      expect((await request.get(`/social/${id}/`)).status()).toBe(404);
    }
  });
});
