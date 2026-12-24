/**
 * Poker in the real play page. Poker is a private game (apps/portal/src/registry.ts): only the
 * owner's own build and the e2e build have its pages, so these tests use the e2e build, and check
 * that the production build has no trace of it. The e2e build lets a test fix
 * the deal and the opponents' actions through `window.__TANPK_POKER__` (src/ui/random.ts), so
 * it knows who wins.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { TEXT_SPACING, textCutOff, textSpills } from './layout.ts';
import { FIXTURE_URL, POKER_DETAIL, POKER_PLAY } from './servers.ts';

const SAVE_KEY = 'tanpk-play:game:poker';

interface Fixed {
  button?: number;
  decks?: string[];
  seed?: number;
  actions?: string[];
  pace?: number;
}

/**
 * The concept's example hand (docs/poker-concept.md, Example player journey). Button Mai, so
 * Quân posts 10 and you post 20. You hold the ace and queen of hearts and make a flush on the
 * river. Hà folds 7♣ 2♦, Dũng raises with T♠ 9♦, Mai calls with K♣ 9♣, Quân folds 5♠ 3♦.
 */
const EXAMPLE: Fixed = {
  button: 3,
  decks: ['Ah Qh 7c 2d Ts 9d Kc 9c 5s 3d Kh 8h 4c 2s Jh'],
  actions: [
    'fold',
    'raise 60',
    'call',
    'fold',
    'bet 120',
    'call',
    'check',
    'check',
    'fold',
    'call',
  ],
  pace: 20,
};
/** Cards no one ever shows in the example hand. */
const NEVER_SHOWN = [
  'Seven of clubs',
  'Two of diamonds',
  'Ten of spades',
  'Nine of diamonds',
  'Five of spades',
  'Three of diamonds',
];

const SEEN = { howToSeen: true };

/** Opens the play page with the deal fixed, and this saved, as if the player had left it there. */
async function openWith(page: Page, fixed: Fixed, data?: object) {
  await page.addInitScript(
    ([key, value, deal]) => {
      (window as unknown as { __TANPK_POKER__: unknown }).__TANPK_POKER__ = JSON.parse(deal);
      if (value && !sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [
      SAVE_KEY,
      data ? JSON.stringify({ v: 1, data, updatedAt: '' }) : '',
      JSON.stringify(fixed),
    ] as const,
  );
  await page.goto(POKER_PLAY);
  await expect(screen(page, 'title')).toBeVisible();
}

async function saved(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').data, SAVE_KEY);
}

function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function axe(page: Page) {
  // Cards are dealt with a short animation: check the colours they settle on.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help}`);
}

/** No card that hasn't been shown is anywhere in the page, in its text or its names. */
async function noHiddenCards(page: Page, hidden: readonly string[]) {
  const html = await page.content();
  for (const card of hidden) expect(html, `${card} is in the page`).not.toContain(card);
}

const screen = (page: Page, name: string) => page.locator(`[data-poker="${name}"]`);
const status = (page: Page) => page.locator('[data-poker="table"] .status');
const live = (page: Page) => page.locator('[data-poker] [aria-live="polite"]');
const seat = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Opponents' }).getByRole('listitem').filter({ hasText: name });
/** What a screen reader hears for a seat: one line, with the drawn parts hidden. */
const seatSays = (page: Page, name: string, line: string) =>
  expect(seat(page, name)).toMatchAriaSnapshot(`- listitem: ${JSON.stringify(line)}`);
/** Folds to a bet, or checks, until the hand is over. */
async function playOut(page: Page) {
  const over = page.getByRole('button', { name: 'Next hand' });
  const turn = page.locator('.status', { hasText: /^Your turn/ });
  const fold = page.getByRole('button', { name: 'Fold' });
  for (let i = 0; i < 20; i += 1) {
    await expect(turn.or(over)).toBeVisible();
    if (await over.isVisible()) return;
    await page.keyboard.press((await fold.getAttribute('aria-disabled')) === 'true' ? 'c' : 'f');
  }
  await expect(over).toBeVisible();
}
const yourTurn = (page: Page, text: string | RegExp) => expect(status(page)).toHaveText(text);

test.describe('on a preview', () => {
  test.use({ baseURL: FIXTURE_URL });

  test('a first session starts with How to play, then plays a hand by keyboard to its summary', async ({
    page,
  }) => {
    const errors = consoleErrors(page);
    await openWith(page, EXAMPLE);
    await expect(page.getByRole('heading', { name: 'Take a seat' })).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // The first New session shows How to play, once.
    await page.getByRole('button', { name: 'New session' }).click();
    await expect(page.getByRole('heading', { name: 'How to play' })).toBeFocused();
    await expect(
      page.getByRole('img', { name: /^For example: Ace of spades, King of spades/ }),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.getByRole('button', { name: 'Start the session' }).click();

    // Before the flop: three opponents have acted, and it's your turn.
    await expect(page.getByRole('heading', { name: 'Hand 1' })).toBeFocused();
    await yourTurn(page, 'Your turn. 40 to call.');
    await expect(live(page)).toHaveText('Quân folds. Your turn. 40 to call.');
    await seatSays(page, 'Dũng', 'Dũng, aggressive. 940 chips. Two cards. Raised to 60.');
    await seatSays(page, 'Mai', 'Mai, casual. 940 chips. Dealer. Two cards. Called 60.');
    await seatSays(page, 'Quân', 'Quân, strategic. 990 chips. Small blind. Folded.');
    const you = page.getByRole('region', { name: 'Your seat' });
    await expect(you.getByRole('img', { name: 'Ace of hearts' })).toBeVisible();
    await expect(you).toContainText('Ace and queen, suited');
    await expect(page.getByRole('img', { name: 'The board: five cards to come' })).toBeVisible();
    await expect(page.locator('.odds')).toHaveText(
      'Pot odds: call 40 to win 150. You need to win 21% of the time for the call to pay.',
    );
    expect(await axe(page)).toEqual([]);
    await noHiddenCards(page, NEVER_SHOWN);

    // The flop: you check, Dũng bets 120 and Mai calls. The pot odds are the concept's.
    await page.keyboard.press('c');
    await yourTurn(page, 'Your turn.');
    await expect(
      page.getByRole('img', {
        name: 'The board: King of hearts, Eight of hearts, Four of clubs, two cards to come',
      }),
    ).toBeVisible();
    await expect(you).toContainText('Ace high, with a flush draw');
    await page.keyboard.press('c');
    await yourTurn(page, 'Your turn. 120 to call.');
    await expect(page.locator('.odds')).toHaveText(
      'Pot odds: call 120 to win 430. You need to win 22% of the time for the call to pay.',
    );

    // R opens the raise panel on the least raise; Escape goes back to Raise.
    await page.keyboard.press('r');
    const slider = page.getByRole('slider', { name: 'Raise to' });
    await expect(slider).toBeFocused();
    await expect(slider).toHaveValue('240');
    await expect(page.getByRole('button', { name: '2x' })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveValue('260');
    await page.keyboard.press('5');
    await expect(page.getByRole('button', { name: 'All in, 940' })).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Raise' })).toBeFocused();

    // Call, check the turn, then bet 200 on the river with the arrow keys.
    await page.keyboard.press('c');
    await yourTurn(page, 'Your turn.');
    await page.keyboard.press('c');
    await yourTurn(page, 'Your turn.');
    await expect(you).toContainText('Flush, ace high');
    await page.keyboard.press('r');
    await expect(page.getByRole('slider', { name: 'Bet' })).toHaveValue('20');
    for (let i = 0; i < 9; i += 1) await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Bet 200' })).toBeVisible();
    await page.keyboard.press('Enter');

    // Dũng folds, Mai calls with a pair of kings: you win 950 with the flush.
    const summary = page.getByRole('region', { name: 'You win 950' });
    await expect(page.getByRole('heading', { name: 'You win 950' })).toBeFocused();
    await expect(summary).toContainText('You win with a flush, ace high.');
    await expect(summary).toContainText('You show a flush, ace high. Mai showed a pair of kings.');
    await expect(summary).toContainText(
      'Your flop call: 120 to win 430, so you needed to win 22% of the time. A flush draw comes in about 35% of the time by the river, so the call paid.',
    );
    await expect(summary.getByRole('listitem')).toHaveCount(4);
    await seatSays(
      page,
      'Mai',
      'Mai, casual. 620 chips. Dealer. Shows King of clubs and Nine of clubs. Pair of kings.',
    );
    await expect(you).toContainText('1,570 chips');
    await expect(
      you.getByRole('img', { name: 'Ace of hearts, in the winning hand' }),
    ).toBeVisible();
    await expect(live(page)).toContainText('You win with a flush, ace high.');
    expect(await axe(page)).toEqual([]);
    await noHiddenCards(page, NEVER_SHOWN);

    // The hand's history, folded away.
    await page.getByText('Hand history').click();
    const flop = page.locator('.history p').filter({ hasText: 'You check. Dũng bets 120.' });
    await expect(flop).toContainText('Flop K♥︎ 8♥︎ 4♣︎:');
    await expect(flop).toContainText('Mai calls 120. You call 120.');
    await expect(flop.locator('.visually-hidden')).toHaveText(
      'Flop, King of hearts, Eight of hearts, Four of clubs:',
    );

    // Enter deals the next hand, unless it's on a control.
    await page.getByRole('heading', { name: 'You win 950' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Hand 2' })).toBeFocused();
    const data = await saved(page);
    expect(data.stats).toMatchObject({ played: 1, won: 1, lost: 0, net: 570, biggestPot: 950 });
    // Only the public record of the hand in play is saved: never a card.
    expect(Object.keys(data.inHand as object).sort()).toEqual([
      'button',
      'folded',
      'hand',
      'totals',
    ]);
    expect(JSON.stringify(data)).not.toMatch(/holes|deck|"rank"|"suit"/);
    expect(errors).toEqual([]);

    await page.goto('/shelf/');
    const entry = page.getByRole('listitem').filter({ hasText: 'Poker' });
    await expect(entry).toContainText('Hand 2, 1,570 chips');
  });

  test('an all-in for less makes a side pot, and each pot is named', async ({ page }) => {
    const session = { started: '2026-12-24', hands: 0, button: -1, bought: 1000 };
    await openWith(
      page,
      {
        button: 3,
        decks: ['As Ah Ks Kd Qs Qd 2c 7d 3c 8d 4h 9s Jc 5d 6h'],
        actions: [
          ...['call', 'call', 'call', 'call'],
          ...['call', 'call', 'fold', 'fold'],
          ...['bet 200', 'call', 'check', 'check', 'check', 'check'],
        ],
        pace: 20,
      },
      { ...SEEN, session: { ...session, stacks: [100, 1000, 1000, 1000, 1000] } },
    );
    await page.getByRole('button', { name: 'Continue' }).click();
    await yourTurn(page, 'Your turn.');
    await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Fold' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    // All in for 100 is a full raise, so the others can call it.
    await page.keyboard.press('a');
    await expect(status(page)).toHaveText('You’re all in.');
    await expect(page.getByRole('heading', { name: 'You win 340 and Hà wins 400' })).toBeFocused();
    const summary = page.getByRole('region', { name: 'You win 340 and Hà wins 400' });
    await expect(summary).toContainText('Main pot, 340: You win with a pair of aces.');
    await expect(summary).toContainText('Side pot, 400: Hà wins with a pair of kings.');
    await expect(summary).toContainText('Dũng showed a pair of queens.');
    await expect(seat(page, 'Hà')).toContainText('Wins 400.');
    expect(await axe(page)).toEqual([]);
  });

  test('running out of chips offers a buy-in, which counts in the result', async ({ page }) => {
    const session = { started: '2026-12-24', hands: 0, button: -1, bought: 1000 };
    await openWith(
      page,
      {
        button: 3,
        decks: ['2c 7d As Ah Ks Kd Qs Qd 3c 8d 4h 9s Jc 5d 6h'],
        actions: ['call', 'fold', 'fold', 'fold'],
        pace: 20,
      },
      { ...SEEN, session: { ...session, stacks: [20, 1000, 1000, 1000, 1000] } },
    );
    await page.getByRole('button', { name: 'Continue' }).click();
    // Your big blind puts you all in; Hà calls, and the cards run out.
    await expect(page.getByRole('heading', { name: 'Hà wins 50' })).toBeFocused();
    await expect(page.getByText('You’re out of chips. Buy in again for 1,000')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next hand' })).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Hand 2' })).toBeFocused();
    await expect(page.getByRole('status')).toHaveText('You buy in again for 1,000 chips.');
    expect((await saved(page)).session).toMatchObject({ hands: 2, bought: 2000 });

    // Leaving folds the hand in play; the session goes into the history.
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Leave table' }).click();
    const over = screen(page, 'over');
    await expect(over.getByRole('heading', { level: 2 })).toBeFocused();
    await expect(over.getByRole('heading', { level: 2 })).toHaveText(
      /^−[\d,]+ chips over 2 hands$/,
    );
    expect(await axe(page)).toEqual([]);
  });

  test('a reload in the middle of a hand counts as a fold', async ({ page }) => {
    await openWith(page, EXAMPLE, SEEN);
    await page.getByRole('button', { name: 'New session' }).click();
    await yourTurn(page, 'Your turn. 40 to call.');
    await page.keyboard.press('c');
    await yourTurn(page, 'Your turn.');
    expect((await saved(page)).inHand).toMatchObject({ hand: 1, totals: [60, 0, 60, 60, 10] });

    await page.reload();
    await expect(screen(page, 'title').getByRole('status')).toHaveText(
      'You left the last hand in the middle, so it counted as a fold: the 60 chips you had put in went to the table.',
    );
    await expect(screen(page, 'title')).toContainText('Your session: Hand 1, 940 chips.');
    const data = await saved(page);
    expect(data.inHand).toBeUndefined();
    expect(data.stats).toMatchObject({ played: 1, lost: 1, net: -60 });

    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { name: 'Hand 2' })).toBeFocused();
  });

  test('the difficulty changes from the next hand, and Hard plays a hand', async ({ page }) => {
    const errors = consoleErrors(page);
    await openWith(page, { seed: 5, pace: 10 }, SEEN);
    await page.getByRole('radio', { name: /^Easy/ }).check();
    expect((await saved(page)).difficulty).toBe('easy');
    await page.getByRole('button', { name: 'New session' }).click();
    await expect(page.locator('.blinds')).toHaveText('Blinds 10/20 · Easy');

    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await page.getByRole('radio', { name: /^Hard/ }).check();
    await page.getByRole('radio', { name: /^Fast/ }).check();
    await expect(page.getByRole('region', { name: 'Menu' })).toContainText(
      'A new difficulty applies from the next hand.',
    );
    expect(await axe(page)).toEqual([]);
    await page.getByRole('button', { name: 'Menu' }).click();
    expect(await saved(page)).toMatchObject({ difficulty: 'hard', speed: 'fast' });
    // The hand in play stays at Easy.
    await expect(page.locator('.blinds')).toHaveText('Blinds 10/20 · Easy');
    await playOut(page);
    await expect(page.locator('.blinds')).toHaveText('Blinds 10/20 · Hard');

    // The next hand is at Hard, the opponents deciding for themselves.
    await page.getByRole('button', { name: 'Next hand' }).click();
    await expect(page.getByRole('heading', { name: 'Hand 2' })).toBeFocused();
    await expect(page.locator('.blinds')).toHaveText('Blinds 10/20 · Hard');
    await playOut(page);
    expect(errors).toEqual([]);
  });

  test.describe('small screens and wider text spacing', () => {
    test.use({ bypassCSP: true }); // to add the reader's style sheet

    test('the table, the raise panel and the summary fit 320px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await openWith(page, EXAMPLE, SEEN);
      await page.getByRole('button', { name: 'New session' }).click();
      await yourTurn(page, 'Your turn. 40 to call.');
      await page.evaluate(() => document.fonts.ready);

      const fits = async (where: string) => {
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(width, `${where} scrolls sideways`).toBeLessThanOrEqual(320);
        expect(await textSpills(page), `${where} runs out of its box`).toEqual([]);
        expect(await textCutOff(page), `${where} cut off`).toEqual([]);
      };
      await fits('the table');
      await page.addStyleTag({ content: TEXT_SPACING });
      await fits('the table with wider spacing');
      await page.keyboard.press('r');
      await fits('the raise panel with wider spacing');
      await page.keyboard.press('Escape');
      await page.keyboard.press('f');
      await expect(page.getByRole('heading', { name: 'Mai wins 390' })).toBeFocused();
      await fits('the summary with wider spacing');
    });
  });

  test('in forced colours, the turn ring, the cards and the winning hand still show', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
    await page.emulateMedia({ forcedColors: 'active' });
    await openWith(page, EXAMPLE, SEEN);
    await page.getByRole('button', { name: 'New session' }).click();
    await yourTurn(page, 'Your turn. 40 to call.');

    const system = (name: string) =>
      page.evaluate((colour) => {
        const probe = document.createElement('span');
        probe.style.color = colour;
        document.body.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      }, name);
    const you = page.getByRole('region', { name: 'Your seat' });
    expect(await you.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(
      await system('Highlight'),
    );
    const card = you.getByRole('img', { name: 'Ace of hearts' });
    expect(await card.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(
      await system('CanvasText'),
    );
    // An empty place on the board keeps its outline.
    const empty = page.locator('.board .empty').first();
    expect(await empty.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dashed');
  });

  test('the detail page offers to try it, in the builds that have it', async ({ page }) => {
    await page.goto(POKER_DETAIL);
    await expect(page.getByRole('link', { name: 'Try Poker' })).toHaveAttribute('href', POKER_PLAY);
  });
});

test('on the live site, Poker has no page and no listing', async ({ page }) => {
  expect((await page.goto(POKER_DETAIL))?.status()).toBe(404);
  expect((await page.goto(POKER_PLAY))?.status()).toBe(404);
  for (const path of ['/', '/games/', '/games/strategy/', '/shelf/']) {
    await page.goto(path);
    await expect(page.locator('main')).not.toContainText('Poker');
  }
});
