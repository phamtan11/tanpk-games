/**
 * Kingdom Advisor in the real play page, on the production build. It's in the workshop as a
 * tryout: it has a play page, but the listings don't offer it. It's played in Vietnamese, so the
 * names here are the ones on screen. A reign is saved as its seed and actions, so tests can
 * start from any point of one by replaying the game's own rules.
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
import { advisor } from '../games/strategy/kingdom-advisor/src/logic/present.ts';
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
  await expect(page.getByRole('heading', { name: 'Vương miện và Hội đồng' })).toBeVisible();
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
  await expect(heading(page, 'Hội đồng hoàng gia')).toBeFocused();
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press('1');
    await expect(heading(page, 'Sắc lệnh', 3)).toBeFocused();
    await page.getByRole('button', { name: 'Đóng dấu sắc lệnh' }).click();
    const next = page.locator('.decree .after .primary');
    await expect(next).toBeFocused();
    await expect(live(page)).toContainText('Đã đóng dấu.');
    const last = (await next.textContent())?.includes('Bế mạc hội đồng');
    await page.keyboard.press('Enter');
    if (last) break;
    await expect(heading(page, 'Hội đồng hoàng gia')).toBeFocused();
  }
  await expect(heading(page, 'Hội đồng đã bế mạc', 3)).toBeFocused();
}

/** Plays the season from the realm: the council if one is due, then the policy as it stands. */
async function playSeason(page: Page) {
  if (await card(page).getByRole('button', { name: 'Họp hội đồng' }).count()) {
    await holdCouncil(page);
    await page.locator('.adjourned').getByRole('button', { name: 'Đặt chính sách' }).click();
  } else {
    await card(page).getByRole('button', { name: 'Đặt chính sách' }).click();
  }
  await expect(page.locator('#v-treasury .policy h3')).toBeFocused();
  await card(page).getByRole('button', { name: 'Kết thúc mùa' }).click();
}

test('a first reign starts with How to play, then a year plays by keyboard, through a reload', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = consoleErrors(page);
  await open(page);
  // The play page and its shell are in Vietnamese too.
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page).toHaveTitle('Chơi Kingdom Advisor: TANPK Play');
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeEnabled();
  await expect(page.getByRole('banner').getByRole('button', { name: 'Âm thanh' })).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // The first reign shows How to play, once.
  await page.getByRole('button', { name: 'Lên ngôi' }).click();
  await expect(heading(page, 'Cách chơi')).toBeFocused();
  await expect(page.getByRole('dialog', { name: 'Cách chơi' })).toContainText(
    'Đọc Sử ký để biết ai đã đúng.',
  );
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await expect(heading(page, 'Vương quốc')).toBeVisible();
  await expect(page.locator('.kbar')).toContainText('Mùa xuân, năm 1');
  await expect(card(page)).toContainText('Hội đồng đang chờ');
  await expect(page.locator('.side')).toContainText('Triều đại của bạn bắt đầu từ mùa xuân này.');
  expect(await axe(page)).toEqual([]);

  // A region on the map, from its list.
  await page.getByRole('button', { name: /^Trấn Bắc/ }).click();
  await expect(page.getByRole('button', { name: /^Trấn Bắc/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(page.locator('.detail h3')).toHaveText('Trấn Bắc: bị cướp');

  // The council: the event, the advice with what each advisor wants, and the options.
  await page.keyboard.press('c');
  await expect(heading(page, 'Hội đồng hoàng gia')).toBeFocused();
  await expect(page.locator('.mcount')).toContainText('Việc 1/1 · Mùa xuân, năm 1');
  await expect(
    page.getByRole('list', { name: 'Lời khuyên của hội đồng' }).getByRole('listitem'),
  ).toHaveCount(3);
  await expect(page.locator('.advisors')).toContainText(`Muốn: ${advisor('tomas').wants}`);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('2');
  await expect(heading(page, 'Sắc lệnh', 3)).toBeFocused();
  await expect(page.locator('.decree .draft')).toContainText('Theo lệnh triều đình:');
  expect(await axe(page)).toEqual([]);
  // Escape goes back to the options, with the drafted one in focus.
  await page.keyboard.press('Escape');
  await expect(page.locator('.opt input').nth(1)).toBeFocused();
  // Arrow keys move the choice without drafting it; Enter drafts it.
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.decree')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Sắc lệnh', 3)).toBeFocused();
  await page.getByRole('button', { name: 'Đóng dấu sắc lệnh' }).click();
  await expect(page.getByRole('button', { name: 'Bế mạc hội đồng' })).toBeFocused();
  await expect(live(page)).toContainText(/^Đã đóng dấu\. .+ Ổn định \d+, [\p{Ll} ]+\.$/u);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Hội đồng đã bế mạc', 3)).toBeFocused();
  expect(await axe(page)).toEqual([]);

  // The policy: high taxes, kept through a reload.
  await page.getByRole('button', { name: 'Đặt chính sách' }).click();
  await expect(page.locator('#v-treasury .policy h3')).toBeFocused();
  await page.locator('#v-treasury label.po').filter({ hasText: 'Cao' }).click();
  await expect(page.locator('.ltable').first()).toContainText('Thuế, cao');
  await expect(card(page)).toContainText('Thuế: cao');
  expect(await axe(page)).toEqual([]);
  expect((await saved(page)).draft?.tax).toBe('high');

  await page.reload();
  await page.getByRole('button', { name: 'Tiếp tục: năm 1, mùa xuân' }).click();
  await expect(heading(page, 'Ngân khố')).toBeVisible();
  await expect(
    page.locator('#v-treasury label.po').filter({ hasText: 'Cao' }).locator('input'),
  ).toBeChecked();

  // The other screens, by their letter keys.
  for (const [key, name] of [
    ['m', 'Quân sự'],
    ['d', 'Ngoại giao'],
    ['h', 'Sử ký'],
    ['g', 'Vương quốc'],
  ] as const) {
    await page.keyboard.press(key);
    await expect(heading(page, name)).toBeFocused();
    expect(await axe(page), name).toEqual([]);
  }
  await page.keyboard.press('h');
  await expect(page.locator('#v-chronicle')).toContainText('Năm 1: 1 sắc lệnh, ');
  await page.getByRole('tab', { name: 'Sắc lệnh' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Thành tích hội đồng' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Thành tích hội đồng' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(await axe(page)).toEqual([]);

  // The end of the season: back to the realm, with what changed.
  await card(page).getByRole('button', { name: 'Kết thúc mùa' }).click();
  await expect(heading(page, 'Vương quốc')).toBeFocused();
  await expect(live(page)).toContainText('Hết mùa xuân, năm 1.');
  await expect(page.locator('.kbar')).toContainText('Mùa hè, năm 1');
  await expect(page.locator('.side')).toContainText('Mùa trước: mùa xuân');
  await expect(page.locator('.side')).toContainText('Thuế cao');
  expect(await axe(page)).toEqual([]);

  // The rest of the year, then its page.
  for (let i = 0; i < 3; i += 1) await playSeason(page);
  await expect(heading(page, 'Hết năm 1')).toBeFocused();
  await expect(page.locator('.yeseasons li')).toHaveCount(4);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card(page)).toContainText('Năm đã hết');
  // Letter keys wait while it's open; it opens again from the next step card.
  await card(page).getByRole('button', { name: 'Đọc trang của năm' }).click();
  await expect(heading(page, 'Hết năm 1')).toBeFocused();
  await page.keyboard.press('g');
  await expect(heading(page, 'Hết năm 1')).toBeFocused();
  await page.getByRole('dialog').getByRole('button', { name: 'Bắt đầu năm 2' }).click();
  await expect(heading(page, 'Vương quốc')).toBeFocused();
  await expect(page.locator('.kbar')).toContainText('Mùa xuân, năm 2');
  expect(errors).toEqual([]);

  // Your shelf has the reign.
  const { reign } = await saved(page);
  if (!reign) throw new Error('No reign saved');
  const summary = await page.evaluate(
    () => document.querySelector('.kbar .stab dd span')?.textContent,
  );
  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Kingdom Advisor' });
  await expect(entry).toContainText(`Năm 2, mùa xuân, ổn định ${summary}`);
  await expect(entry.locator('[data-field="lastResult"]')).toHaveAttribute('lang', 'vi');
});

test('the end of a year comes back after a reload', async ({ page }) => {
  const errors = consoleErrors(page);
  const year = atYearEnd();
  await openWith(page, { ...SEEN, reign: reignOf(year) });
  await page.getByRole('button', { name: 'Tiếp tục: năm 1, mùa đông' }).click();
  await expect(heading(page, 'Hết năm 1')).toBeFocused();
  await page.getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(heading(page, 'Sử ký')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a finished reign ends on its own page', async ({ page }) => {
  // Its title, the kingdom over the reign, and the advice followed.
  const errors = consoleErrors(page);
  const done = play(21, weigh);
  await openWith(page, { ...SEEN, reign: reignOf(done) });
  const name = title(done).name;
  await expect(page.locator('.titlecard')).toContainText(
    `Triều đại trước kết thúc sau ${done.seasons.length} mùa: ${name}.`,
  );
  await page.getByRole('button', { name: 'Đọc trang cuối' }).click();
  await expect(heading(page, 'Hồi kết triều đại')).toBeFocused();
  await expect(page.getByRole('heading', { name, level: 3 })).toBeVisible();
  await expect(page.locator('.reigncharts figure')).toHaveCount(5);
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: 'Bắt đầu triều đại mới' }).click();
  await expect(page.locator('.kbar')).toContainText('Mùa xuân, năm 1');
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
    await page.getByRole('button', { name: /^Tiếp tục/ }).click();
    await expect(heading(page, 'Vương quốc')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const fits = async (where: string) => {
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width, `${where} scrolls sideways`).toBeLessThanOrEqual(320);
      expect(await textSpills(page), `${where} runs out of its box`).toEqual([]);
      expect(await textCutOff(page), `${where} cut off`).toEqual([]);
    };
    await page.addStyleTag({ content: TEXT_SPACING });
    await fits('the realm');
    await page.getByRole('button', { name: 'Họp hội đồng' }).click();
    await expect(heading(page, 'Hội đồng hoàng gia')).toBeFocused();
    await fits('the council');
    await page.locator('.opt').first().click();
    await expect(heading(page, 'Sắc lệnh', 3)).toBeFocused();
    await expect(page.getByRole('button', { name: 'Đóng dấu sắc lệnh' })).toBeInViewport();
    await fits('the decree');
    await page.getByRole('button', { name: 'Đóng dấu sắc lệnh' }).click();
    await page.getByRole('button', { name: 'Bế mạc hội đồng' }).click();
    await page.getByRole('button', { name: 'Đặt chính sách' }).click();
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
  await page.getByRole('button', { name: /^Tiếp tục/ }).click();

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
  await page.locator('.opt').filter({ hasNotText: 'Không cố vấn nào ủng hộ' }).first().hover();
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
  await expect(page.getByText('Played in Vietnamese.')).toBeVisible();

  await page.goto('/games/');
  const box = page.getByRole('listitem').filter({ hasText: 'Kingdom Advisor' });
  await expect(box).toContainText('In the workshop');
  await expect(box.getByRole('link', { name: /^Play/ })).toHaveCount(0);
});
