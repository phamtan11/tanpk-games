/**
 * Vocabulary Challenge in the real play page, on the production build. It's in the workshop as a
 * tryout: it has a play page, but the listings don't offer it. The game saves after every step,
 * so tests read the right answer from its saved data.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { packs } from '../games/english/vocabulary-challenge/src/content/index.ts';
import { dailyWords } from '../games/english/vocabulary-challenge/src/logic/daily.ts';
import { VOCAB_DETAIL, VOCAB_PLAY } from './servers.ts';

const SAVE_KEY = 'tanpk-play:game:vocabulary-challenge';
const SETTINGS_KEY = 'tanpk-play:settings';

interface SavedRound {
  daily?: string;
  index: number;
  score: number;
  answered: boolean;
  prompts: { retry: boolean; wordId: string }[];
  question: { answer: number; options: string[] };
}

interface Saved {
  round?: SavedRound;
  words: Record<string, { box: number; lastCorrect: boolean }>;
}

async function saved(page: Page): Promise<Saved> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').data, SAVE_KEY);
}

async function current(page: Page): Promise<SavedRound> {
  const { round } = await saved(page);
  if (!round) throw new Error('No round in progress');
  return round;
}

/** The key that picks the right answer (1 to 4), or a wrong one. */
async function key(page: Page, right: boolean): Promise<string> {
  const { question } = await current(page);
  const choice = right ? question.answer : (question.answer + 1) % question.options.length;
  return String(choice + 1);
}

function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function axe(page: Page) {
  // The word card fades in: check the colours it settles on. (A cancelled animation rejects.)
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help}`);
}

const screen = (page: Page, name: string) => page.locator(`[data-vocab="${name}"]`);
const ask = (page: Page) => page.locator('#vc-ask');
const result = (page: Page) => page.locator('#vc-result');
const band = (page: Page) => page.getByRole('region', { name: 'Round' });

async function open(page: Page) {
  await page.goto(VOCAB_PLAY);
  await expect(screen(page, 'title')).toBeVisible();
}

test('a whole round can be played by keyboard, and it reaches Your shelf', async ({ page }) => {
  const errors = consoleErrors(page);
  await open(page);
  await expect(page.getByRole('radio', { name: /^Meetings/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: /^Relaxed/ })).toBeChecked();
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: 'Start round' }).click();
  await expect(ask(page)).toBeFocused();
  await expect(band(page)).toContainText('Word 1 of 10');
  expect(await axe(page)).toEqual([]);

  // Miss the first word: the right answer is marked, and the word comes back as practice.
  await page.keyboard.press(await key(page, false));
  await expect(result(page)).toBeFocused();
  await expect(result(page)).toHaveText('Not quite');
  await expect(page.getByRole('button', { name: /: the answer$/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /: your pick$/ })).toBeDisabled();
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Enter');

  let practised = false;
  for (let step = 0; step < 20; step += 1) {
    const { round } = await saved(page);
    if (!round) break;
    await expect(ask(page)).toBeFocused();
    if (round.prompts[round.index]?.retry) {
      practised = true;
      await expect(band(page).getByText('Practice', { exact: true })).toBeVisible();
    }
    await page.keyboard.press(String(round.question.answer + 1));
    await expect(result(page)).toContainText('Right');
    await page.keyboard.press('Enter');
  }
  expect(practised).toBe(true);

  await expect(page.getByRole('heading', { name: 'Round complete' })).toBeFocused();
  await expect(screen(page, 'summary')).toContainText('9 of 10 right first time');
  await expect(page.getByRole('img', { name: '2 of 3 stars' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(errors).toEqual([]);

  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Vocabulary Challenge' });
  await expect(entry).toContainText('Once');
  await expect(entry).toContainText('9 of 10, Meetings');
  await expect(entry.getByRole('link', { name: 'Play again' })).toHaveAttribute('href', VOCAB_PLAY);
});

test('a reload carries on mid-round, with the score and the answer', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Start round' }).click();
  await page.keyboard.press(await key(page, true));
  await expect(result(page)).toContainText('Right +100');

  await page.reload();
  await expect(screen(page, 'title')).toContainText('round in progress: word 1 of 10');
  await page.getByRole('button', { name: 'Continue round' }).click();
  await expect(band(page)).toContainText('100');
  await expect(page.getByRole('button', { name: /: the answer$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Next word' }).click();
  await expect(band(page)).toContainText('Word 2 of 10');
  expect((await current(page)).index).toBe(1);
});

/** A fake clock that only moves when the test moves it. */
async function stopTime(page: Page) {
  const start = new Date('2026-12-21T09:00:00');
  await page.clock.install({ time: start });
  await open(page);
  await page.clock.pauseAt(new Date(start.getTime() + 60 * 60_000));
}

test('Sprint gives 12 seconds a word, and pausing stops the clock', async ({ page }) => {
  await stopTime(page);
  await page.getByRole('radio', { name: /^Sprint/ }).check();
  await page.getByRole('button', { name: 'Start round' }).click();
  const timer = page.getByRole('timer');
  await expect(timer).toHaveAccessibleName('12 seconds left');
  await expect(timer).toHaveText('12s');

  // The display follows animation frames: a little over 5 seconds puts it past 7.
  await page.clock.runFor(5_100);
  await expect(timer).toHaveText('7s');

  // Paused for a minute: no time passes on the word.
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  await page.clock.runFor(60_000);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeHidden();
  await expect(timer).toHaveText('7s');
  await expect(result(page)).toBeHidden();

  await page.clock.runFor(8_000);
  await expect(result(page)).toHaveText('Time’s up');
  await expect(page.getByRole('button', { name: /: the answer$/ })).toBeVisible();
  expect((await current(page)).score).toBe(0);
});

test('in forced colours, the timer and the answer marks still show', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
  // High contrast mode drops background colours, so these draw in the text colour.
  await page.emulateMedia({ forcedColors: 'active' });
  await stopTime(page);
  await page.getByRole('radio', { name: /^Sprint/ }).check();
  await page.getByRole('button', { name: 'Start round' }).click();
  const text = await page.evaluate(() => getComputedStyle(document.body).color);
  const style = (selector: string, property: 'backgroundColor' | 'stroke') =>
    page.locator(selector).evaluate((el, p) => getComputedStyle(el)[p], property);
  expect(await style('.timer .fill', 'backgroundColor')).toBe(text);

  await page.keyboard.press(await key(page, false));
  await expect(result(page)).toHaveText('Not quite');
  expect(await style('.tile.right .sign', 'stroke')).toBe(text);
  expect(await style('.tile.wrong .sign', 'stroke')).toBe(text);
});

test('a fast Sprint answer scores a speed bonus', async ({ page }) => {
  await stopTime(page);
  await page.getByRole('radio', { name: /^Sprint/ }).check();
  await page.getByRole('button', { name: 'Start round' }).click();
  await page.clock.runFor(6_000);
  await page.keyboard.press(await key(page, true));
  // 6 seconds left of 12: 100 + 25.
  await expect(result(page)).toContainText('+125');
});

test('peeking at the Vietnamese costs 20, and it can be turned off', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Start round' }).click();
  await page.getByRole('button', { name: 'Peek at the Vietnamese, −20 points' }).click();
  await expect(page.getByText(/^Tiếng Việt:/)).toBeVisible();
  await page.keyboard.press(await key(page, true));
  await expect(result(page)).toContainText('Right +80');
  await expect(page.locator('[data-feedback] [lang="vi"]')).toBeVisible();

  await page.reload();
  const vietnamese = page.getByRole('checkbox', { name: /Show Vietnamese meanings/ });
  await expect(vietnamese).toBeChecked();
  await vietnamese.uncheck();
  // A player setting: saved for every game.
  const settings = await page.evaluate((k) => localStorage.getItem(k), SETTINGS_KEY);
  expect(JSON.parse(settings ?? '{}')).toMatchObject({ hintLanguage: 'none' });

  await page.getByRole('button', { name: 'Start a new round' }).click();
  await expect(ask(page)).toBeFocused();
  await expect(page.getByRole('button', { name: /Peek/ })).toHaveCount(0);
  await page.keyboard.press(await key(page, true));
  await expect(result(page)).toContainText('Right +100');
  await expect(page.locator('[data-feedback] [lang="vi"]')).toHaveCount(0);
});

test('a missed word is in the review deck, and How to play explains the score', async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole('button', { name: 'Review deck (0)' })).toBeVisible();
  await page.getByRole('button', { name: 'Start round' }).click();
  await page.keyboard.press(await key(page, false));
  await expect(result(page)).toHaveText('Not quite');

  await page.reload();
  await page.getByRole('button', { name: 'Review deck (1)' }).click();
  await expect(page.getByRole('heading', { name: 'Review deck' })).toBeFocused();
  await expect(screen(page, 'review').getByRole('listitem')).toHaveCount(1);
  await expect(screen(page, 'review')).toContainText('Missed once');
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeFocused();
  await expect(page.getByRole('table')).toContainText('(100 + 25) × 1.5 = 188');
  expect(await axe(page)).toEqual([]);

  // The scoring table is the widest thing in the game. It still fits a 320px phone.
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('the detail page offers to try it, while the listings keep it in the workshop', async ({
  page,
}) => {
  await page.goto(VOCAB_DETAIL);
  await expect(page.getByText(/^In the workshop\. This game isn't finished yet/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Try Vocabulary Challenge' })).toHaveAttribute(
    'href',
    VOCAB_PLAY,
  );
  expect(await axe(page)).toEqual([]);

  await page.goto('/games/');
  const box = page.getByRole('listitem').filter({ hasText: 'Vocabulary Challenge' });
  await expect(box).toContainText('In the workshop');
  await expect(box.getByRole('link', { name: /^Play/ })).toHaveCount(0);
});

/** Copying and the share sheet, recorded instead of done. */
async function recordSharing(page: Page) {
  await page.addInitScript(() => {
    const record = window as unknown as { copied?: string; shared?: ShareData };
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) => {
          record.copied = text;
          return Promise.resolve();
        },
      },
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: (data: ShareData) => {
        record.shared = data;
        return Promise.resolve();
      },
    });
  });
}

const sharing = (page: Page) =>
  page.evaluate(() => {
    const { copied, shared } = window as unknown as { copied?: string; shared?: ShareData };
    return { copied, shared };
  });

/** Answers until the round ends: the first answer wrong, then all right, practice too. */
async function playMissingFirst(page: Page) {
  await page.keyboard.press(await key(page, false));
  for (let step = 0; step < 20; step += 1) {
    await page.keyboard.press('Enter');
    const { round } = await saved(page);
    if (!round) break;
    await expect(ask(page)).toBeFocused();
    await page.keyboard.press(String(round.question.answer + 1));
    await expect(result(page)).toContainText('Right');
  }
}

const DAY = '2026-12-23';
const daily = (page: Page) => page.getByRole('region', { name: 'Today’s challenge' });

test('today’s challenge is the same for everyone, untimed, and its result can be shared', async ({
  page,
}) => {
  const errors = consoleErrors(page);
  await recordSharing(page);
  await page.clock.setFixedTime(new Date(`${DAY}T09:00:00`));
  await open(page);
  // The mode chosen for packs doesn't apply: the challenge is never timed.
  await page.getByRole('radio', { name: /^Sprint/ }).check();
  await expect(daily(page)).toContainText('The same ten words for everyone today');
  await daily(page).getByRole('button', { name: 'Play today’s challenge' }).click();
  await expect(ask(page)).toBeFocused();
  await expect(band(page)).toContainText('Word 1 of 10');
  await expect(page.getByRole('timer')).toHaveCount(0);
  const { round } = await saved(page);
  expect(round?.daily).toBe(DAY);
  expect(round?.prompts.map((p) => p.wordId)).toEqual(dailyWords(packs, DAY));

  await playMissingFirst(page);
  await expect(page.getByRole('heading', { name: 'Challenge complete' })).toBeFocused();
  await expect(screen(page, 'summary')).toContainText('Daily challenge, 23 December 2026');
  await expect(screen(page, 'summary')).toContainText('9 of 10 right first time');
  await expect(screen(page, 'summary')).not.toContainText('personal best');
  // Missed first, then 9 right in a row: 3 × 100 + 4 × 150 + 2 × 200.
  const shared = (await page.locator('pre').textContent()) ?? '';
  expect(shared).toMatch(
    new RegExp(
      `^Vocabulary Challenge, 23 Dec 2026: 9/10, 1,300 points\\n🟧🟩🟩🟩🟩🟩🟩🟩🟩🟩\\nhttp://[^/]+${VOCAB_DETAIL}$`,
    ),
  );
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: 'Copy result' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toHaveText(
    'Copied. Paste it anywhere.',
  );
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  expect(await sharing(page)).toEqual({ copied: shared, shared: { text: shared } });
  expect(errors).toEqual([]);

  // Done for today: the title card shows the result, and the packs' stars are untouched.
  await page.getByRole('button', { name: 'Choose a pack' }).click();
  await expect(daily(page)).toContainText('You got 9 of 10 right first time');
  await expect(daily(page).getByRole('button', { name: /^Play/ })).toHaveCount(0);
  await expect(daily(page).getByRole('button', { name: 'Copy result' })).toBeVisible();
  await expect(page.getByRole('img', { name: '0 of 3 stars' })).toHaveCount(packs.length);
  expect(await axe(page)).toEqual([]);

  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Vocabulary Challenge' });
  await expect(entry).toContainText('9 of 10, Daily challenge');
});

test('a challenge carries on after a reload, and the next day brings a new one', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(`${DAY}T22:00:00`));
  await open(page);
  await page.getByRole('button', { name: 'Play today’s challenge' }).click();
  await page.keyboard.press(await key(page, true));
  await expect(result(page)).toContainText('Right +100');

  await page.reload();
  await expect(screen(page, 'title')).toContainText(
    'You have today’s challenge in progress: word 1 of 10.',
  );
  await expect(daily(page)).toHaveCount(0);

  // After midnight, it's yesterday's challenge, and today's is waiting.
  await page.clock.setFixedTime(new Date('2026-12-24T07:00:00'));
  await page.reload();
  await expect(screen(page, 'title')).toContainText(
    'You have the challenge for 23 December 2026 in progress: word 1 of 10.',
  );
  await expect(daily(page)).toContainText('Starting it ends your round in progress.');
  await page.getByRole('button', { name: 'Continue round' }).click();
  await expect(band(page)).toContainText('100');
  await page.getByRole('button', { name: 'Next word' }).click();
  await expect(band(page)).toContainText('Word 2 of 10');
  expect((await current(page)).daily).toBe(DAY);
});
