/**
 * Kingdom Advisor in the real play page, on the production build. It's in the workshop as a
 * tryout: it has a play page, but the listings don't offer it. A reign is saved as its seed and
 * actions, so tests can start from any point of one by replaying the game's own rules.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  apply,
  current,
  draftPolicy,
  start,
  type ReignState,
} from '../games/strategy/kingdom-advisor/src/logic/reign.ts';
import { shelfSummary, title } from '../games/strategy/kingdom-advisor/src/logic/summary.ts';
import { play, weigh } from '../games/strategy/kingdom-advisor/test/simulate.ts';
import { TEXT_SPACING, textCutOff, textSpills } from './layout.ts';
import { KINGDOM_DETAIL, KINGDOM_PLAY } from './servers.ts';

const SAVE_KEY = 'tanpk-play:game:kingdom-advisor';

interface Saved {
  reign?: { seed: number; log: ReignState['log'] };
  titles: string[];
  view?: string;
  draft?: { tax: string };
}

async function saved(page: Page): Promise<Saved> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').data, SAVE_KEY);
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
  await page.goto(KINGDOM_PLAY);
  await expect(page.getByRole('heading', { name: 'The Crown & The Council' })).toBeVisible();
}

const reignOf = (s: ReignState) => ({ seed: s.seed, log: s.log });
const SEEN = { titles: [], howToSeen: true };

/** A reign at its first council. */
const atCouncil = (seed = 5) => start(seed);

/** A reign at the end of its first year: the year's page is due. */
function atYearEnd(seed = 5): ReignState {
  let s = start(seed);
  while (s.phase !== 'year') {
    s =
      s.phase === 'council'
        ? apply(s, { type: 'decide', option: current(s)!.event.options[0]!.id })
        : apply(s, { type: 'end', policy: draftPolicy(s) });
  }
  return s;
}

function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function axe(page: Page) {
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.target.join(' ')})`);
}

const live = (page: Page) => page.locator('.kingdom > p[aria-live="polite"]');
const card = (page: Page) => page.locator('.nextcard');
const heading = (page: Page, name: string, level = 2) =>
  page.getByRole('heading', { name, level, exact: true });

/** Decides every matter before the council with key 1, sealing each decree. */
async function holdCouncil(page: Page) {
  await page.keyboard.press('c');
  await expect(heading(page, 'Royal council')).toBeFocused();
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press('1');
    await expect(heading(page, 'The decree', 3)).toBeFocused();
    await page.getByRole('button', { name: 'Seal the decree' }).click();
    const next = page.locator('.decree .after .primary');
    await expect(next).toBeFocused();
    await expect(live(page)).toContainText('Sealed.');
    const last = (await next.textContent())?.includes('Close the council');
    await page.keyboard.press('Enter');
    if (last) break;
    await expect(heading(page, 'Royal council')).toBeFocused();
  }
  await expect(heading(page, 'The council is adjourned', 3)).toBeFocused();
}

/** Plays the season from the realm: the council if one is due, then the policy as it stands. */
async function playSeason(page: Page) {
  if (await card(page).getByRole('button', { name: 'Convene the council' }).count()) {
    await holdCouncil(page);
    await page
      .locator('.adjourned')
      .getByRole('button', { name: "Set the season's policy" })
      .click();
  } else {
    await card(page).getByRole('button', { name: "Set the season's policy" }).click();
  }
  await expect(page.locator('#v-treasury .policy h3')).toBeFocused();
  await card(page).getByRole('button', { name: 'End the season' }).click();
}

test('a first reign starts with How to play, then a year plays by keyboard, through a reload', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = consoleErrors(page);
  await open(page);
  expect(await axe(page)).toEqual([]);

  // The first reign shows How to play, once.
  await page.getByRole('button', { name: 'Begin your reign' }).click();
  await expect(heading(page, 'How to play')).toBeFocused();
  await expect(page.getByRole('dialog', { name: 'How to play' })).toContainText(
    'Read the Chronicle to see who was right.',
  );
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await expect(heading(page, 'Realm')).toBeVisible();
  await expect(page.locator('.kbar')).toContainText('Spring, year 1');
  await expect(card(page)).toContainText('The council awaits');
  await expect(page.locator('.side')).toContainText('Your reign begins this spring.');
  expect(await axe(page)).toEqual([]);

  // A region on the map, from its list.
  await page.getByRole('button', { name: /^Northmarch/ }).click();
  await expect(page.getByRole('button', { name: /^Northmarch/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(page.locator('.detail h3')).toHaveText('Northmarch: raided');

  // The council: the event, the advice with what each advisor wants, and the options.
  await page.keyboard.press('c');
  await expect(heading(page, 'Royal council')).toBeFocused();
  await expect(page.locator('.mcount')).toContainText('Matter 1 of 1 · Spring, year 1');
  await expect(
    page.getByRole('list', { name: "The council's advice" }).getByRole('listitem'),
  ).toHaveCount(3);
  await expect(page.locator('.advisors')).toContainText(
    'Wants: full granaries and a calm countryside',
  );
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('2');
  await expect(heading(page, 'The decree', 3)).toBeFocused();
  await expect(page.locator('.decree .draft')).toContainText('By order of the crown:');
  expect(await axe(page)).toEqual([]);
  // Escape goes back to the options, with the drafted one in focus.
  await page.keyboard.press('Escape');
  await expect(page.locator('.opt input').nth(1)).toBeFocused();
  // Arrow keys move the choice without drafting it; Enter drafts it.
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.decree')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(heading(page, 'The decree', 3)).toBeFocused();
  await page.getByRole('button', { name: 'Seal the decree' }).click();
  await expect(page.getByRole('button', { name: 'Close the council' })).toBeFocused();
  await expect(live(page)).toContainText(/^Sealed\. .+ Stability \d+, \w+\.$/);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(heading(page, 'The council is adjourned', 3)).toBeFocused();
  expect(await axe(page)).toEqual([]);

  // The policy: high taxes, kept through a reload.
  await page.getByRole('button', { name: "Set the season's policy" }).click();
  await expect(page.locator('#v-treasury .policy h3')).toBeFocused();
  await page.locator('#v-treasury label.po').filter({ hasText: 'High' }).click();
  await expect(page.locator('.ltable').first()).toContainText('Taxes, high');
  await expect(card(page)).toContainText('Taxes: high');
  expect(await axe(page)).toEqual([]);
  expect((await saved(page)).draft?.tax).toBe('high');

  await page.reload();
  await page.getByRole('button', { name: 'Continue: year 1, spring' }).click();
  await expect(heading(page, 'Treasury')).toBeVisible();
  await expect(
    page.locator('#v-treasury label.po').filter({ hasText: 'High' }).locator('input'),
  ).toBeChecked();

  // The other screens, by their letter keys.
  for (const [key, name] of [
    ['m', 'Military'],
    ['d', 'Diplomacy'],
    ['h', 'Chronicle'],
    ['g', 'Realm'],
  ] as const) {
    await page.keyboard.press(key);
    await expect(heading(page, name)).toBeFocused();
    expect(await axe(page), name).toEqual([]);
  }
  await page.keyboard.press('h');
  await expect(page.locator('#v-chronicle')).toContainText('Year 1: 1 decree, ');
  await page.getByRole('tab', { name: 'The decrees' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: "The council's record" })).toBeFocused();
  await expect(page.getByRole('tab', { name: "The council's record" })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(await axe(page)).toEqual([]);

  // The end of the season: back to the realm, with what changed.
  await card(page).getByRole('button', { name: 'End the season' }).click();
  await expect(heading(page, 'Realm')).toBeFocused();
  await expect(live(page)).toContainText('Spring, year 1 ends.');
  await expect(page.locator('.kbar')).toContainText('Summer, year 1');
  await expect(page.locator('.side')).toContainText('Last season: spring');
  await expect(page.locator('.side')).toContainText('High taxes');
  expect(await axe(page)).toEqual([]);

  // The rest of the year, then its page.
  for (let i = 0; i < 3; i += 1) await playSeason(page);
  await expect(heading(page, 'The end of year 1')).toBeFocused();
  await expect(page.locator('.yeseasons li')).toHaveCount(4);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card(page)).toContainText('The year is over');
  // Letter keys wait while it's open; it opens again from the next step card.
  await card(page).getByRole('button', { name: "Read the year's page" }).click();
  await expect(heading(page, 'The end of year 1')).toBeFocused();
  await page.keyboard.press('g');
  await expect(heading(page, 'The end of year 1')).toBeFocused();
  await page.getByRole('dialog').getByRole('button', { name: 'Begin year 2' }).click();
  await expect(heading(page, 'Realm')).toBeFocused();
  await expect(page.locator('.kbar')).toContainText('Spring, year 2');
  expect(errors).toEqual([]);

  // Your shelf has the reign.
  const { reign } = await saved(page);
  if (!reign) throw new Error('No reign saved');
  const summary = await page.evaluate(
    () => document.querySelector('.kbar .stab dd span')?.textContent,
  );
  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Kingdom Advisor' });
  await expect(entry).toContainText(`Year 2, spring, stability ${summary}`);
});

test('the end of a year comes back after a reload', async ({ page }) => {
  const errors = consoleErrors(page);
  const year = atYearEnd();
  await openWith(page, { ...SEEN, reign: reignOf(year) });
  await page.getByRole('button', { name: 'Continue: year 1, winter' }).click();
  await expect(heading(page, 'The end of year 1')).toBeFocused();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(heading(page, 'Chronicle')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a finished reign ends on its own page', async ({ page }) => {
  // Its title, the kingdom over the reign, and the advice followed.
  const errors = consoleErrors(page);
  const done = play(21, weigh);
  await openWith(page, { ...SEEN, reign: reignOf(done) });
  const name = title(done).name;
  await expect(page.locator('.titlecard')).toContainText(
    `Your last reign ended after ${done.seasons.length} seasons: ${name}.`,
  );
  await page.getByRole('button', { name: 'Read its last page' }).click();
  await expect(heading(page, 'The end of the reign')).toBeFocused();
  await expect(page.getByRole('heading', { name, level: 3 })).toBeVisible();
  await expect(page.locator('.reigncharts figure')).toHaveCount(5);
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: 'Begin a new reign' }).click();
  await expect(page.locator('.kbar')).toContainText('Spring, year 1');
  expect(errors).toEqual([]);

  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Kingdom Advisor' });
  await expect(entry).toContainText(shelfSummary(start(0)));
});

test.describe('small screens and wider text spacing', () => {
  test.use({ bypassCSP: true }); // to add the reader's style sheet

  test('the realm, the council, the decree and the treasury fit 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openWith(page, { ...SEEN, reign: reignOf(atCouncil()) });
    await page.getByRole('button', { name: /^Continue/ }).click();
    await expect(heading(page, 'Realm')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const fits = async (where: string) => {
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width, `${where} scrolls sideways`).toBeLessThanOrEqual(320);
      expect(await textSpills(page), `${where} runs out of its box`).toEqual([]);
      expect(await textCutOff(page), `${where} cut off`).toEqual([]);
    };
    await page.addStyleTag({ content: TEXT_SPACING });
    await fits('the realm');
    await page.getByRole('button', { name: 'Convene the council' }).click();
    await expect(heading(page, 'Royal council')).toBeFocused();
    await fits('the council');
    await page.locator('.opt').first().click();
    await expect(heading(page, 'The decree', 3)).toBeFocused();
    await expect(page.getByRole('button', { name: 'Seal the decree' })).toBeInViewport();
    await fits('the decree');
    await page.getByRole('button', { name: 'Seal the decree' }).click();
    await page.getByRole('button', { name: 'Close the council' }).click();
    await page.getByRole('button', { name: "Set the season's policy" }).click();
    await expect(page.locator('#v-treasury .policy h3')).toBeFocused();
    await fits('the treasury');
  });
});

test('in forced colours, the seal, the choices and the stability meter still show', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
  await page.emulateMedia({ forcedColors: 'active' });
  await openWith(page, { ...SEEN, reign: reignOf(atCouncil()) });
  await page.getByRole('button', { name: /^Continue/ }).click();

  const system = (name: string) =>
    page.evaluate((colour) => {
      const probe = document.createElement('span');
      probe.style.color = colour;
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, name);
  const text = await system('CanvasText');
  const meter = page.locator('.kbar .meter i');
  expect(await meter.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(text);
  const tab = page.locator('.tabs .tab[aria-current="page"]');
  expect(await tab.evaluate((el) => getComputedStyle(el).outlineColor)).toBe(
    await system('Highlight'),
  );

  await page.keyboard.press('c');
  await page.locator('.opt').filter({ hasNotText: 'No advisor backs this' }).first().hover();
  expect(
    await page
      .locator('.adv.lit')
      .first()
      .evaluate((el) => getComputedStyle(el).outlineColor),
  ).toBe(await system('Highlight'));
  await page.keyboard.press('1');
  const seal = page.locator('.seal .disc');
  expect(await seal.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(
    await system('ButtonText'),
  );
});

test('the detail page offers to try it, while the listings keep it in the workshop', async ({
  page,
}) => {
  await page.goto(KINGDOM_DETAIL);
  await expect(page.getByText(/^In the workshop\. This game isn't finished yet/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Try Kingdom Advisor' })).toHaveAttribute(
    'href',
    KINGDOM_PLAY,
  );

  await page.goto('/games/');
  const box = page.getByRole('listitem').filter({ hasText: 'Kingdom Advisor' });
  await expect(box).toContainText('In the workshop');
  await expect(box.getByRole('link', { name: /^Play/ })).toHaveCount(0);
});
