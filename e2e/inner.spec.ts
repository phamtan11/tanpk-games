/**
 * Inner Journey in the real play page. It can be played on previews only (registry.ts, `tryout:
 * 'previews'`), so these tests use the e2e build, and check that the production build has its
 * detail page and no more. They judge what the game does, not how it looks: CI has no GPU, and
 * looks are reviewed on one (docs/inner-journey/visual-review.md).
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';
import { TEXT_SPACING, textCutOff, textSpills } from './layout.ts';
import { FIXTURE_URL, INNER_DETAIL, INNER_PLAY } from './servers.ts';

const SAVE_KEY = 'tanpk-play:game:inner-journey';
const SETTINGS_KEY = 'tanpk-play:settings';
const GAME_CHUNK = /\/_astro\/game\.[\w-]+\.js$/;
const WORLD_CHUNK = /\/_astro\/world\.[\w-]+\.js$/;

const journey = (page: Page) => page.locator('.journey');
const phase = (page: Page, name: string) =>
  expect(journey(page)).toHaveAttribute('data-phase', name);
const world = (page: Page, state: string) =>
  expect(journey(page)).toHaveAttribute('data-world', state);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function open(page: Page) {
  await page.goto(INNER_PLAY);
  await expect(page.getByRole('heading', { name: 'Inner Journey', level: 2 })).toBeVisible();
}

/** Skips a test about the 3D world where the browser has no WebGL 2, as WebKit may not on CI. */
async function needsWebGL(page: Page, browserName: string) {
  const has = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
  });
  if (browserName === 'chromium') expect(has, 'Chromium always has WebGL 2').toBe(true);
  test.skip(!has, 'This browser has no WebGL 2 on this machine');
}

function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.target.join(' ')})`);
}

/** Takes the graphics memory away, as a browser does when it runs short. */
const loseContext = (page: Page) =>
  journey(page)
    .locator('canvas')
    .evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(),
    );

test.describe('on a preview', () => {
  test.use({ baseURL: FIXTURE_URL });

  // Without a GPU, Chromium draws every pixel in software: fewer of them, and the tests don't wait.
  test.beforeEach(async ({ page, browserName }) => {
    if (browserName === 'chromium') await page.setViewportSize({ width: 800, height: 500 });
  });

  test('the title and the page around it switch between English and Vietnamese', async ({
    page,
  }) => {
    const errors = consoleErrors(page);
    await open(page);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('Play Inner Journey: TANPK Play');
    await expect(button(page, 'Begin')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
    expect(await axe(page)).toEqual([]);

    await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
    await expect(html).toHaveAttribute('lang', 'vi');
    await expect(page).toHaveTitle('Chơi Inner Journey: TANPK Play');
    await expect(button(page, 'Bắt đầu')).toBeVisible();
    await expect(journey(page).getByText('Đi ngược một dòng sông yên tĩnh')).toBeVisible();
    const bar = page.getByRole('banner');
    await expect(bar.getByRole('link', { name: 'Quay lại trang Inner Journey' })).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Âm thanh' })).toBeVisible();
    await bar.getByRole('button', { name: 'Tạm dừng' }).click();
    const menu = page.getByRole('dialog', { name: 'Đã tạm dừng' });
    await expect(menu.getByRole('link', { name: 'Rời trò chơi' })).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await menu.getByRole('button', { name: 'Chơi tiếp' }).click();
    await expect(menu).toBeHidden();

    // The choice is remembered, for every game with two languages.
    await page.reload();
    await expect(button(page, 'Bắt đầu')).toBeVisible();
    await expect(html).toHaveAttribute('lang', 'vi');
    const settings = await page.evaluate((key) => localStorage.getItem(key), SETTINGS_KEY);
    expect(JSON.parse(settings ?? '{}')).toEqual({ language: 'vi' });

    await page.getByRole('radio', { name: 'English' }).check();
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('Play Inner Journey: TANPK Play');
    await expect(bar.getByRole('button', { name: 'Pause' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test.describe('for a player whose browser is in Vietnamese', () => {
    test.use({ locale: 'vi-VN' });

    test('it starts in Vietnamese, the loading card included', async ({ page }) => {
      const held: Route[] = [];
      await page.route(GAME_CHUNK, (route) => void held.push(route));
      await page.goto(INNER_PLAY, { waitUntil: 'domcontentloaded' });
      const card = page.locator('[data-title-card]');
      await expect(card).toContainText('Đi ngược một dòng sông yên tĩnh, và để lại vài điều');
      await expect(card).toContainText('Đang tải trò chơi…');
      await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
      await expect.poll(() => held.length).toBeGreaterThan(0);
      for (const route of held) await route.continue();
      await expect(button(page, 'Bắt đầu')).toBeVisible();
      await expect(card).toBeHidden();
    });

    test('a game that’s only in English stays in English', async ({ page }) => {
      await page.goto('/games/puzzle/logic-challenge/play/');
      await expect(page.locator('[data-title-card]')).toBeHidden();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.getByRole('banner').getByRole('button', { name: 'Pause' })).toBeVisible();
    });
  });

  test('Begin starts a walk, and Continue comes back to it, after a reload too', async ({
    page,
    browserName,
  }) => {
    const errors = consoleErrors(page);
    await open(page);
    await needsWebGL(page, browserName);
    await phase(page, 'main-menu');
    // Nothing takes the focus as the page loads.
    await expect(page.locator('body')).toBeFocused();

    await button(page, 'Begin').focus();
    await page.keyboard.press('Enter');
    await phase(page, 'exploring');
    await expect(button(page, 'Back to the title')).toBeFocused();
    expect(await axe(page)).toEqual([]);
    await page.keyboard.press('Enter');
    await phase(page, 'main-menu');
    await expect(page.getByRole('heading', { name: 'Inner Journey', level: 2 })).toBeFocused();
    await expect(button(page, 'Continue')).toBeVisible();

    const saved = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
    expect(JSON.parse(saved ?? '{}')).toMatchObject({
      v: 1,
      data: { chapter: { area: 'shore', visited: ['shore'], fragments: [] }, reflections: [] },
    });
    await page.reload();
    await button(page, 'Continue').click();
    await phase(page, 'exploring');
    expect(errors).toEqual([]);
  });

  test('Begin works before the world has arrived, and can be taken back', async ({
    page,
    browserName,
  }) => {
    const held: Route[] = [];
    await page.route(WORLD_CHUNK, (route) => void held.push(route));
    await page.goto(INNER_PLAY, { waitUntil: 'domcontentloaded' });
    await needsWebGL(page, browserName);
    await button(page, 'Begin').click();
    await phase(page, 'loading-world');
    await expect(page.getByRole('status').filter({ hasText: 'Loading the river…' })).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await button(page, 'Back to the title').click();
    await phase(page, 'main-menu');

    await button(page, 'Continue').click();
    await phase(page, 'loading-world');
    await expect.poll(() => held.length).toBeGreaterThan(0);
    for (const route of held) await route.continue();
    await phase(page, 'exploring');
  });

  test('a pause stops the drawing completely, until the player resumes', async ({
    page,
    browserName,
  }) => {
    await page.addInitScript(() => {
      const count = window as unknown as { draws: number };
      count.draws = 0;
      if (typeof WebGL2RenderingContext === 'undefined') return;
      const { drawElements } = WebGL2RenderingContext.prototype;
      WebGL2RenderingContext.prototype.drawElements = function (...args) {
        count.draws += 1;
        drawElements.apply(this, args);
      };
    });
    const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
    await open(page);
    await needsWebGL(page, browserName);
    await button(page, 'Begin').click();
    await phase(page, 'exploring');

    await page.getByRole('banner').getByRole('button', { name: 'Pause' }).click();
    await phase(page, 'paused');
    const stopped = await draws();
    await page.waitForTimeout(400);
    expect(await draws()).toBe(stopped);

    await page.getByRole('dialog').getByRole('button', { name: 'Resume' }).click();
    await phase(page, 'exploring');
    await expect.poll(draws).toBeGreaterThan(stopped + 2);
  });

  test('when the browser takes the picture away, the walk waits and carries on', async ({
    page,
    browserName,
  }) => {
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    await button(page, 'Begin').click();
    await phase(page, 'exploring');

    await loseContext(page);
    await phase(page, 'paused');
    await expect(page.getByRole('heading', { name: 'The picture stopped' })).toBeVisible();
    await expect(button(page, 'Carry on')).toBeFocused();
    expect(await axe(page)).toEqual([]);

    // Resuming from the pause menu can't bring it back by itself.
    await page.getByRole('banner').getByRole('button', { name: 'Pause' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Resume' }).click();
    await phase(page, 'paused');

    await button(page, 'Carry on').click();
    await world(page, 'ready');
    await phase(page, 'exploring');

    // On the title there is nothing to stop: Begin makes a new picture by itself.
    await button(page, 'Back to the title').click();
    await loseContext(page);
    await world(page, 'lost');
    await phase(page, 'main-menu');
    await button(page, 'Continue').click();
    await phase(page, 'exploring');
  });

  test('without WebGL 2, the title still works and says what the walk needs', async ({ page }) => {
    const errors = consoleErrors(page);
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: never[]
      ) {
        return args[0] === 'webgl2' ? null : (get as (...a: never[]) => unknown).apply(this, args);
      } as typeof get;
    });
    await open(page);
    await world(page, 'unsupported');
    await expect(page.getByText('The walk needs WebGL 2')).toBeVisible();
    await expect(button(page, 'Begin')).toHaveCount(0);
    await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
    await expect(page.getByText('Chuyến đi cần WebGL 2')).toBeVisible();
    expect(await axe(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('when the world doesn’t arrive, the title says so and offers another try', async ({
    page,
    browserName,
  }) => {
    await page.route(WORLD_CHUNK, (route) => route.abort());
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'failed');
    await expect(
      page.getByRole('status').filter({ hasText: "The river didn't load." }),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);

    await page.unroute(WORLD_CHUNK);
    await button(page, 'Try again').click();
    await world(page, 'ready');
    await expect(button(page, 'Begin')).toBeVisible();
  });

  // The moments a visit can end at, one by one. Fifty loads of the real page, paused at random,
  // are tried by hand (docs/inner-journey/progress.md).
  test('a visit gives its WebGL context back, whenever it ends', async ({ page, browserName }) => {
    const errors = consoleErrors(page);
    await page.addInitScript(() => {
      const contexts: WebGL2RenderingContext[] = [];
      (window as unknown as { contexts: typeof contexts }).contexts = contexts;
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: never[]
      ) {
        const context = (get as (...a: never[]) => unknown).apply(this, args);
        if (args[0] === 'webgl2' && context) contexts.push(context as WebGL2RenderingContext);
        return context;
      } as typeof get;
    });
    const chunk = page.waitForResponse(GAME_CHUNK);
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');

    const made = await page.evaluate(
      async (url) => {
        type Visit = { pause(): void; resume(): void; destroy(): void };
        const { mount } = (await import(url)) as {
          mount: (el: HTMLElement, ctx: object) => Visit;
        };
        const context = {
          storage: { load: () => undefined, save: () => undefined, clear: () => undefined },
          getSettings: () => ({
            sound: true,
            reducedMotion: false,
            hintLanguage: 'vi',
            language: 'en',
          }),
          onSettingsChange: () => () => undefined,
          updateSettings: () => undefined,
          exit: () => undefined,
          shareUrl: '',
          report: () => undefined,
        };
        const { contexts } = window as unknown as { contexts: unknown[] };
        const start = contexts.length;
        const until = async (done: () => boolean) => {
          while (!done()) await new Promise((resolve) => setTimeout(resolve, 5));
        };
        for (const ends of ['at once', 'as its shaders compile', 'after its first frame']) {
          for (const state of ['running', 'paused', 'resumed']) {
            const el = document.createElement('div');
            el.style.width = '200px';
            el.style.height = '150px';
            document.body.append(el);
            const before = contexts.length;
            const visit = mount(el, context);
            if (ends !== 'at once') await until(() => contexts.length > before);
            if (ends === 'after its first frame') {
              await until(() => el.querySelector('[data-world="ready"]') !== null);
            }
            if (state !== 'running') visit.pause();
            if (state === 'resumed') visit.resume();
            visit.destroy();
            el.remove();
          }
        }
        return contexts.length - start;
      },
      (await chunk).url(),
    );
    // Those that ended at once never made one.
    expect(made).toBe(6);

    const alive = () =>
      page.evaluate(
        () =>
          (window as unknown as { contexts: WebGL2RenderingContext[] }).contexts.filter(
            (context) => !context.isContextLost(),
          ).length,
      );
    await expect.poll(alive, 'only the page’s own is left').toBe(1);
    await world(page, 'ready');
    expect(errors).toEqual([]);
  });

  test.describe('small screens and wider text spacing', () => {
    test.use({ bypassCSP: true }); // to add the reader's style sheet

    test('the title, the walk and a stopped picture fit 320px', async ({ page, browserName }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await page.evaluate(() => document.fonts.ready);

      const fits = async (where: string) => {
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(width, `${where} scrolls sideways`).toBeLessThanOrEqual(320);
        expect(await textSpills(page), `${where} runs out of its box`).toEqual([]);
        expect(await textCutOff(page), `${where} cut off`).toEqual([]);
      };
      await fits('the title in English');
      await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
      await fits('the title in Vietnamese');
      await page.addStyleTag({ content: TEXT_SPACING });
      await fits('the title in Vietnamese with wider spacing');
      await button(page, 'Bắt đầu').click();
      await phase(page, 'exploring');
      await fits('the walk with wider spacing');
      await loseContext(page);
      await expect(button(page, 'Đi tiếp')).toBeVisible();
      await fits('the stopped picture with wider spacing');
      await page.getByRole('banner').getByRole('button', { name: 'Tạm dừng' }).click();
      await fits('the pause menu in Vietnamese with wider spacing');
    });
  });

  test('in forced colours, the words keep a plain background and the choice still shows', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    const title = page.locator('.journey .title');
    expect(await title.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');
    const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(await title.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(canvas);
    // The browser draws the radio buttons itself, in its own colours.
    const radio = page.getByRole('radio', { name: 'English' });
    expect(await radio.evaluate((el) => getComputedStyle(el).appearance)).toBe('auto');
    expect(await axe(page)).toEqual([]);

    await button(page, 'Begin').click();
    await phase(page, 'exploring');
    const back = button(page, 'Back to the title');
    expect(await back.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(canvas);
  });

  test('the detail page offers to try it, and says it’s in two languages', async ({ page }) => {
    await page.goto(INNER_DETAIL);
    await expect(page.getByText('Played in English or Vietnamese.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Try Inner Journey' })).toHaveAttribute(
      'href',
      INNER_PLAY,
    );
  });
});

test('on the live site, Inner Journey is in the workshop, with nothing to play yet', async ({
  page,
}) => {
  await page.goto(INNER_DETAIL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inner Journey');
  await expect(page.getByText("This game isn't playable yet.")).toBeVisible();
  await expect(page.locator(`a[href="${INNER_PLAY}"]`)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Mindfulness' }).first()).toHaveAttribute(
    'href',
    '/games/mindfulness/',
  );
  expect((await page.goto(INNER_PLAY))?.status()).toBe(404);
  await page.goto('/games/mindfulness/');
  await expect(page.getByRole('link', { name: 'Inner Journey', exact: true })).toBeVisible();
});

test('Your shelf marks the language a result was written in', async ({ page }) => {
  await page.goto('/shelf/');
  await page.evaluate(() => {
    const entry = {
      lastPlayed: new Date().toISOString(),
      completions: 0,
      lastResult: 'Bờ Tỉnh Thức',
      lastResultLanguage: 'vi',
    };
    localStorage.setItem(
      'tanpk-play:shelf',
      JSON.stringify({ v: 1, games: { 'inner-journey': entry } }),
    );
  });
  await page.reload();
  const entry = page.getByRole('listitem').filter({ hasText: 'Inner Journey' });
  const result = entry.locator('[data-field="lastResult"]');
  await expect(result).toHaveText('Bờ Tỉnh Thức');
  await expect(result).toHaveAttribute('lang', 'vi');
  // The live site has nothing to continue yet: only the way to the detail page.
  await expect(entry.getByRole('link')).toHaveCount(1);
});
