/**
 * Logic Challenge in the real play page, on the production build. It's in the workshop as a
 * tryout: it has a play page, but the listings don't offer it. A round is saved as its seed and
 * results, so tests rebuild each grid with the game's own generator and know its answer.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { describe } from '../games/puzzle/logic-challenge/src/logic/pieces.ts';
import type { Grid } from '../games/puzzle/logic-challenge/src/logic/generator.ts';
import {
  currentGrid,
  dailySeed,
  hintFor,
  score,
  whyWrong,
  type Round,
} from '../games/puzzle/logic-challenge/src/logic/round.ts';
import { report } from '../games/puzzle/logic-challenge/src/logic/save.ts';
import { TEXT_SPACING, textCutOff, textSpills } from './layout.ts';
import { LOGIC_DETAIL, LOGIC_PLAY } from './servers.ts';

const SAVE_KEY = 'tanpk-play:game:logic-challenge';

interface Saved {
  round?: Round;
  best: number;
  found: string[];
}

async function saved(page: Page): Promise<Saved> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').data, SAVE_KEY);
}

/** The grid to answer, rebuilt from the saved round. */
async function grid(page: Page): Promise<Grid> {
  const { round } = await saved(page);
  if (!round) throw new Error('No round in progress');
  return currentGrid(round);
}

/** The key for the right piece, or for a wrong one that the hint hasn't crossed off. */
function key(g: Grid, right: boolean): string {
  if (right) return String(g.answer + 1);
  const crossed = hintFor(g).crossed;
  const wrong = [1, 2, 3].map((k) => (g.answer + k) % 4).find((i) => !crossed.includes(i)) ?? 0;
  return String(wrong + 1);
}

/** Opens the play page with this saved, as if the player had left it there. */
async function openWith(page: Page, data: object) {
  await page.addInitScript(
    ([k, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(k, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [SAVE_KEY, JSON.stringify({ v: 1, data, updatedAt: '' })],
  );
  await open(page);
}

async function open(page: Page) {
  await page.goto(LOGIC_PLAY);
  await expect(screen(page, 'title')).toBeVisible();
}

const SEEN = { best: 0, topLevel: 0, found: [], howToSeen: true };

function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function axe(page: Page) {
  // The answer drops into the gap: check the colours it settles on.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help}`);
}

const screen = (page: Page, name: string) => page.locator(`[data-logic="${name}"]`);
const ask = (page: Page) => page.locator('#lc-ask');
const result = (page: Page) => page.locator('#lc-result');
const status = (page: Page) => page.locator('[data-logic="grid"] .status');
const piece = (page: Page, n: number) =>
  page.getByRole('button', { name: new RegExp(`^Piece ${n}:`) });

test('a first round starts with How to play, then plays by keyboard to Your shelf', async ({
  page,
}) => {
  const errors = consoleErrors(page);
  await open(page);
  await expect(page.getByRole('heading', { name: 'Find the missing piece' })).toBeVisible();
  await expect(screen(page, 'title')).toContainText(/Rules found\s*0 of 13/);
  expect(await axe(page)).toEqual([]);

  // The first Play shows How to play, once.
  await page.getByRole('button', { name: 'Play a round' }).click();
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeFocused();
  await expect(page.getByRole('cell', { name: '50 × 4 = 200' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Play the round' }).click();

  await expect(ask(page)).toBeFocused();
  await expect(status(page)).toContainText('Grid 1 of 10');
  await expect(status(page)).toContainText('Level 1 of 7');
  let g = await grid(page);
  // Every cell and every piece is said in words.
  await expect(
    page.getByRole('img', { name: `Row 1, column 1: ${describe(g.cells[0]!)}` }),
  ).toBeVisible();
  await expect(page.getByRole('img', { name: 'Row 3, column 3: the gap' })).toBeVisible();
  await expect(piece(page, 1)).toHaveAccessibleName(`Piece 1: ${describe(g.options[0]!)}`);
  expect(await axe(page)).toEqual([]);

  // H: one rule, and two pieces crossed off that can't be picked.
  const hint = hintFor(g);
  await page.keyboard.press('h');
  await expect(page.locator('[data-hint]')).toContainText(hint.text);
  await expect(page.getByRole('button', { name: 'Hint shown' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await expect(page.locator('[aria-live="polite"]')).toContainText(`Hint: ${hint.text}`);
  for (const i of hint.crossed) await expect(piece(page, i + 1)).toContainText('Crossed off');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press(String((hint.crossed[0] ?? 0) + 1));
  await expect(result(page)).toHaveCount(0);

  await page.keyboard.press(key(g, true));
  await expect(result(page)).toBeFocused();
  await expect(result(page)).toContainText('Right, with the hint');
  await expect(result(page)).toContainText('+50 points');
  await expect(page.locator('#lc-why')).toHaveText('Next grid: level 2, a level harder.');
  await expect(
    page.getByRole('img', { name: /^Row 3, column 3, the missing piece: / }),
  ).toBeVisible();
  await expect(piece(page, g.answer + 1)).toContainText('Right piece');
  expect(await axe(page)).toEqual([]);

  // Enter: the next grid, a level up. Then a wrong pick says which rule it breaks.
  await page.keyboard.press('Enter');
  await expect(ask(page)).toBeFocused();
  await expect(status(page)).toContainText('Grid 2 of 10');
  await expect(status(page)).toContainText('Level 2 of 7');
  g = await grid(page);
  const wrong = key(g, false);
  const why = whyWrong(g, Number(wrong) - 1);
  await page.keyboard.press(wrong);
  await expect(result(page)).toBeFocused();
  await expect(result(page)).toContainText('Not this one');
  await expect(result(page)).toContainText('0 points');
  await expect(page.locator('#lc-why')).toHaveText(
    `Your piece has ${why?.has}; the gap needs ${why?.needs}. ${why?.rule} Next grid: level 1, a level easier.`,
  );
  await expect(piece(page, Number(wrong))).toContainText('Your pick');
  expect(await axe(page)).toEqual([]);

  // The rest of the round, all right.
  for (let i = 2; i < 10; i += 1) {
    await page.keyboard.press('Enter');
    await expect(ask(page)).toBeFocused();
    await expect(status(page)).toContainText(`Grid ${i + 1} of 10`);
    await page.keyboard.press(key(await grid(page), true));
    await expect(result(page)).toContainText('Right');
  }
  await expect(page.getByRole('button', { name: 'See how you did' })).toBeVisible();
  const { round, best } = await saved(page);
  if (!round) throw new Error('No round saved');
  const points = score(round);
  expect(best).toBe(points);

  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Round complete' })).toBeFocused();
  await expect(screen(page, 'result')).toContainText(
    new RegExp(`${points.toLocaleString('en')}\\s*points`),
  );
  await expect(screen(page, 'result')).toContainText('9 of 10 right');
  await expect(screen(page, 'result')).toContainText('New best round');
  await expect(page.getByRole('list', { name: 'Your grids' }).getByRole('listitem')).toHaveCount(
    10,
  );
  await expect(page.getByText('Grid 2, level 2: missed')).toBeAttached();
  expect(await axe(page)).toEqual([]);
  expect(errors).toEqual([]);

  // Your shelf has the round.
  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Logic Challenge' });
  await expect(entry).toContainText(report(round).summary);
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

const DAY = '2026-12-23';
const daily = (page: Page) => page.getByRole('region', { name: 'Today’s grids' });

test('today’s grids are the same for everyone, and the result can be shared', async ({ page }) => {
  const errors = consoleErrors(page);
  await recordSharing(page);
  await page.clock.setFixedTime(new Date(`${DAY}T09:00:00`));
  await openWith(page, SEEN);
  await expect(daily(page)).toContainText('5 grids, levels 3 to 7, the same for everyone today.');
  await daily(page).getByRole('button', { name: 'Play today’s grids' }).click();
  await expect(ask(page)).toBeFocused();
  await expect(status(page)).toContainText('Today’s grids: grid 1 of 5');
  await expect(status(page)).toContainText('Level 3 of 7');
  expect((await saved(page)).round?.seed).toBe(dailySeed(DAY));

  // Right, right after a hint, missed, right, right: levels 3 to 7.
  const plan = ['right', 'hint', 'wrong', 'right', 'right'];
  for (const [i, step] of plan.entries()) {
    if (i > 0) {
      await page.keyboard.press('Enter');
      await expect(status(page)).toContainText(`Level ${i + 3} of 7`);
    }
    const g = await grid(page);
    if (step === 'hint') await page.keyboard.press('h');
    await page.keyboard.press(key(g, step !== 'wrong'));
    await expect(result(page)).toBeFocused();
  }
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { name: 'Today’s grids, done' })).toBeFocused();
  await expect(screen(page, 'result')).toContainText('The grids for 23 December 2026');
  await expect(screen(page, 'result')).not.toContainText('Best round');
  // 300 + 50 × 4 + 0 + 600 + 700.
  const shared = (await page.locator('[data-share-text]').textContent()) ?? '';
  expect(shared).toMatch(
    new RegExp(
      `^Logic Challenge, 23 Dec 2026: 4/5, 1,800 points\\n🟦🟨⬜🟦🟦\\nhttp://[^/]+${LOGIC_DETAIL}$`,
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

  // Done for today: the title card has the result, and the best round is untouched.
  await page.getByRole('button', { name: 'Back to the start' }).click();
  await expect(daily(page)).toContainText('You got 4 of 5 for 1,800 points.');
  await expect(daily(page).getByRole('button', { name: /^Play/ })).toHaveCount(0);
  await expect(daily(page).getByRole('button', { name: 'Copy result' })).toBeVisible();
  await expect(screen(page, 'title')).toContainText(/Best round\s*None yet/);
  expect(await axe(page)).toEqual([]);

  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Logic Challenge' });
  await expect(entry).toContainText("4 of 5, Today's grids");
});

test('a reload carries on mid-round, with the hint kept', async ({ page }) => {
  await openWith(page, SEEN);
  await page.getByRole('button', { name: 'Play a round' }).click();
  await page.keyboard.press(key(await grid(page), true));
  await expect(result(page)).toContainText('+100 points');
  await page.keyboard.press('Enter');
  await page.keyboard.press('h');
  await expect(page.locator('[data-hint]')).toBeVisible();

  await page.reload();
  await expect(screen(page, 'title')).toContainText(
    'You have a round in progress: grid 2 of 10, level 2.',
  );
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(status(page)).toContainText('Grid 2 of 10');
  await expect(status(page)).toContainText('100 points');
  await expect(page.locator('[data-hint]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hint shown' })).toBeVisible();

  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Logic Challenge' });
  await expect(entry).toContainText('Grid 2 of 10, level 2');
});

test.describe('small screens and wider text spacing', () => {
  test.use({ bypassCSP: true }); // to add the reader's style sheet

  test('a grid, its feedback and the result fit 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    // The last grid of a round, high up the staircase.
    const results = [
      'right',
      'right',
      'right',
      'right',
      'right',
      'right',
      'wrong',
      'right',
      'right',
    ];
    await openWith(page, { ...SEEN, round: { mode: 'round', seed: 7, results, hinted: false } });
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.keyboard.press(key(await grid(page), false));
    await expect(result(page)).toBeFocused();
    await page.evaluate(() => document.fonts.ready);

    const fits = async (where: string) => {
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width, `${where} scrolls sideways`).toBeLessThanOrEqual(320);
      expect(await textSpills(page), `${where} runs out of its box`).toEqual([]);
      expect(await textCutOff(page), `${where} cut off`).toEqual([]);
    };
    await fits('the grid');
    // At 320px a board cell is about 80px, so even the smallest shape shows its fill.
    const cell = await page.getByRole('img', { name: /^Row 1, column 1: / }).boundingBox();
    expect(cell?.width).toBeGreaterThanOrEqual(70);
    await page.addStyleTag({ content: TEXT_SPACING });
    await fits('the grid with wider spacing');

    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Round complete' })).toBeFocused();
    await fits('the result with wider spacing');
  });
});

test('in forced colours, the shapes, the level and the answer still show', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
  await page.emulateMedia({ forcedColors: 'active' });
  await openWith(page, {
    ...SEEN,
    round: { mode: 'round', seed: 3, results: ['right'], hinted: false },
  });
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.keyboard.press(key(await grid(page), true));
  await expect(result(page)).toBeFocused();

  const system = (name: string) =>
    page.evaluate((colour) => {
      const probe = document.createElement('span');
      probe.style.color = colour;
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, name);
  const text = await page.evaluate(() => getComputedStyle(document.body).color);
  const rung = page.locator('.rung.on').first();
  expect(await rung.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(text);
  const answer = page.locator('[data-answer]');
  expect(await answer.evaluate((el) => getComputedStyle(el).outlineColor)).toBe(
    await system('Highlight'),
  );
  // Shapes are drawn in currentColor, so they take the system's text colour.
  const shape = page.locator('[data-logic="grid"] .cell path').first();
  expect(await shape.evaluate((el) => getComputedStyle(el).stroke)).toBe(
    await system('CanvasText'),
  );
});

test('the detail page offers to try it, while the listings keep it in the workshop', async ({
  page,
}) => {
  await page.goto(LOGIC_DETAIL);
  await expect(page.getByText(/^In the workshop\. This game isn't finished yet/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Try Logic Challenge' })).toHaveAttribute(
    'href',
    LOGIC_PLAY,
  );

  await page.goto('/games/');
  const box = page.getByRole('listitem').filter({ hasText: 'Logic Challenge' });
  await expect(box).toContainText('In the workshop');
  await expect(box.getByRole('link', { name: /^Play/ })).toHaveCount(0);
});
