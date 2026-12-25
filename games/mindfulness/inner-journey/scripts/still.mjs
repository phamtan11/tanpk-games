#!/usr/bin/env node
/**
 * The picture behind the title until the world has loaded, taken from the world itself: once
 * wide, once tall. Run it again when the first view changes. It needs a computer with a graphics
 * chip, and the game's e2e build or dev server (TANPK_E2E=1), which has the test hook:
 *   node scripts/still.mjs http://localhost:4330
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const game = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(resolve(game, '../../../package.json'))('@playwright/test');
const base = process.argv[2] ?? 'http://localhost:4330';

const STILLS = [
  { name: 'still-wide', width: 1600, height: 900, most: 150 },
  { name: 'still-tall', width: 720, height: 1440, most: 80 },
];

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
try {
  for (const { name, width, height, most } of STILLS) {
    // The page's own security policy would refuse the style added below.
    const page = await browser.newPage({ viewport: { width, height }, bypassCSP: true });
    await page.addInitScript(() => {
      const data = { settings: { quality: 'high' } };
      const saved = { v: 1, updatedAt: new Date().toISOString(), data };
      localStorage.setItem('tanpk-play:game:inner-journey', JSON.stringify(saved));
    });
    await page.goto(`${base}/games/mindfulness/inner-journey/play/`);
    await page.locator('.journey[data-world="ready"]').waitFor({ timeout: 40000 });
    await page.addStyleTag({
      content: `.journey { position: fixed !important; inset: 0; z-index: 99 }
        .journey > :not(.world) { display: none !important }
        .journey .world { transition: none !important }
        astro-dev-toolbar { display: none }`,
    });
    await page.waitForTimeout(2500);
    const shot = (await page.screenshot()).toString('base64');
    const blank = await browser.newPage();
    const encoded = await blank.evaluate(
      async ({ shot, most }) => {
        const image = await createImageBitmap(
          await (await fetch(`data:image/png;base64,${shot}`)).blob(),
        );
        const canvas = new OffscreenCanvas(image.width, image.height);
        canvas.getContext('2d').drawImage(image, 0, 0);
        // As good as fits.
        for (let quality = 0.86; quality > 0.2; quality -= 0.04) {
          const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
          if (blob.size > most * 1024) continue;
          const bytes = new Uint8Array(await blob.arrayBuffer());
          let text = '';
          for (const byte of bytes) text += String.fromCharCode(byte);
          return { quality, text: btoa(text) };
        }
        throw new Error('The picture is too large at any quality');
      },
      { shot, most },
    );
    const bytes = Buffer.from(encoded.text, 'base64');
    writeFileSync(join(game, 'assets', `${name}.webp`), bytes);
    console.log(
      `${(bytes.length / 1024).toFixed(1)} KB  ${name}.webp, ${width} × ${height}, quality ${encoded.quality.toFixed(2)}`,
    );
    await page.close();
    await blank.close();
  }
} finally {
  await browser.close();
}
