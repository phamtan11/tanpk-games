/**
 * Moving progress on Your shelf: export it to a file, then import that file in another browser
 * (here, the same browser with its storage cleared). On the production build.
 */
import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SHELF = 'tanpk-play:shelf';
const SETTINGS = 'tanpk-play:settings';
const VOCAB = 'tanpk-play:game:vocabulary-challenge';
const SIM = 'tanpk-play:game:em-simulator';

const now = new Date().toISOString();
const vocabEntry = { lastPlayed: now, completions: 2, best: 1880, lastResult: '9 of 10, Meetings' };
const simEntry = { lastPlayed: now, completions: 0, lastResult: 'Week 2 of 3, Mentor mode' };
const progress: Record<string, unknown> = {
  [SHELF]: { v: 1, games: { 'vocabulary-challenge': vocabEntry, 'em-simulator': simEntry } },
  [SETTINGS]: { sound: false },
  [VOCAB]: { v: 1, data: { words: {} }, updatedAt: now },
  [SIM]: { v: 1, data: { endings: ['late'] }, updatedAt: now },
};

/** Replaces this browser's saved data, then reloads Your shelf. */
async function device(page: Page, values: Record<string, unknown>) {
  await page.goto('/shelf/');
  await page.evaluate((entries) => {
    localStorage.clear();
    for (const [key, value] of Object.entries(entries)) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }, values);
  await page.reload();
}

async function saved(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() =>
    Object.fromEntries(
      Object.keys(localStorage)
        .filter((key) => key.startsWith('tanpk-play:'))
        .map((key) => [key, JSON.parse(localStorage.getItem(key) ?? 'null') as unknown]),
    ),
  );
}

/** Picks a file through the Import button, as a player would. */
async function importFile(page: Page, file: string | { name: string; buffer: Buffer }) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import progress' }).click();
  await (
    await chooser
  ).setFiles(typeof file === 'string' ? file : { ...file, mimeType: 'application/json' });
}

const status = (page: Page) => page.getByRole('status').filter({ hasText: /\w/ });
const entry = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title });

async function axe(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help}`);
}

test('progress exports to a file, and imports in another browser', async ({ page }) => {
  await device(page, progress);
  await expect(entry(page, 'Vocabulary Challenge')).toContainText('Twice');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export progress' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^tanpk-play-progress-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(status(page)).toHaveText(
    `Exported your progress in Engineering Manager Simulator and Vocabulary Challenge to ${file.suggestedFilename()}.`,
  );
  const path = await file.path();
  const exported = JSON.parse(await readFile(path, 'utf8')) as { format: string; keys: unknown };
  expect(exported.format).toBe('tanpk-play-progress');
  expect(exported.keys).toEqual(progress);

  // Another browser: nothing saved yet.
  await device(page, {});
  await expect(page.getByText('Nothing here yet.')).toBeVisible();
  await importFile(page, path);
  const question = page.getByText(/^This file has your progress in /);
  await expect(question).toBeFocused();
  await expect(question).toContainText('Engineering Manager Simulator and Vocabulary Challenge');
  await expect(question).not.toContainText('replaces');
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: 'Import progress' }).last().click();
  await expect(status(page)).toHaveText(
    'Imported. Your shelf now shows the progress from the file.',
  );
  await expect(page.getByRole('button', { name: 'Import progress' })).toBeFocused();
  await expect(entry(page, 'Vocabulary Challenge')).toContainText('1,880');
  await expect(entry(page, 'Engineering Manager Simulator')).toContainText('Week 2 of 3');
  expect(await saved(page)).toEqual(progress);
});

test('an import asks before it replaces progress, and Cancel keeps it', async ({ page }) => {
  const mine = { [SHELF]: { v: 1, games: { 'em-simulator': simEntry } }, [SIM]: progress[SIM] };
  const theirs = {
    format: 'tanpk-play-progress',
    v: 1,
    exportedAt: now,
    keys: {
      [SHELF]: { v: 1, games: { 'vocabulary-challenge': vocabEntry } },
      [VOCAB]: progress[VOCAB],
    },
  };
  const file = { name: 'theirs.json', buffer: Buffer.from(JSON.stringify(theirs)) };
  await device(page, mine);

  await importFile(page, file);
  await expect(
    page.getByText(/^This file has your progress in Vocabulary Challenge/),
  ).toContainText('Importing it replaces the progress in this browser.');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Import progress' })).toBeFocused();
  expect(await saved(page)).toEqual(mine);

  // Escape cancels too.
  await importFile(page, file);
  await expect(page.getByRole('button', { name: 'Replace my progress' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Replace my progress' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Import progress' })).toBeFocused();
  expect(await saved(page)).toEqual(mine);

  await importFile(page, file);
  await page.getByRole('button', { name: 'Replace my progress' }).click();
  await expect(entry(page, 'Vocabulary Challenge')).toBeVisible();
  await expect(entry(page, 'Engineering Manager Simulator')).toBeHidden();
  expect(await saved(page)).toEqual(theirs.keys);
});

test('a file that is not a progress file is refused, and nothing is exported from nothing', async ({
  page,
}) => {
  await device(page, {});
  await page.getByRole('button', { name: 'Export progress' }).click();
  await expect(status(page)).toHaveText(/^There's nothing to export yet\./);

  await importFile(page, { name: 'notes.json', buffer: Buffer.from('{"hello": "world"}') });
  await expect(status(page)).toHaveText(
    "That file isn't a TANPK Play progress file. Choose a file you exported from Your shelf.",
  );
  await expect(page.getByRole('button', { name: 'Replace my progress' })).toBeHidden();
  expect(await saved(page)).toEqual({});
});
