/**
 * Inner Journey in the real play page. It's in the workshop as a tryout. Most of these tests use
 * the e2e build, which has the hooks they need, and one opens the game on the production build.
 * They judge what the game does, not how it looks: CI has no GPU, and looks are reviewed on one
 * (docs/inner-journey/visual-review.md).
 *
 * Without a GPU the processor draws every pixel, a second or so for a frame. So most tests ask
 * for a sketch of the world: the land is all there to walk on, but only the sky and the Wanderer
 * are drawn. One test for each browser draws all of it.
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
/** Long enough for a busy machine without a GPU. */
const SOON = { timeout: 20_000 };
const phase = (page: Page, name: string) =>
  expect(journey(page)).toHaveAttribute('data-phase', name, SOON);
const world = (page: Page, state: string) =>
  expect(journey(page)).toHaveAttribute('data-world', state, SOON);
const scene = (page: Page) => page.getByRole('application');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function open(page: Page) {
  await page.goto(INNER_PLAY);
  await expect(page.getByRole('heading', { name: 'Inner Journey', level: 2 })).toBeVisible();
}

type Volume = 'master' | 'music' | 'ambience' | 'effects';
/** The hook that src/world/world.ts leaves in the e2e build. */
interface Hook {
  stand(x: number, z: number, facing: number, yaw?: number): void;
  state(): {
    walker: { x: number; z: number; facing: number };
    orbit: { yaw: number; pitch: number };
    quality: string;
    /** What's at hand, and what the camera shows. */
    near?: string;
    shot: string;
    /** How the puzzles stand: the stones that are lit, and which way each crystal points. */
    lit: string[];
    turns: Record<string, number>;
    /** How far they've sat down: 0 to 1. */
    seated: number;
  };
  sound(): {
    on: boolean;
    layers: string[];
    steps: number;
    phrases: number;
    volumes: Record<Volume, number>;
    played: string[];
  };
  /** Puts the Wanderer somewhere, looking that way. */
  stand(x: number, z: number, facing: number): void;
  info(): { calls: number; triangles: number };
}
/** The hook that src/ui/session.svelte.ts leaves there. */
interface SitHook {
  /** Lets time go by at once, for whoever is meditating. */
  skip(seconds: number): void;
  tones(): { on: boolean; full: number };
}
type Hooked = typeof globalThis & { __TANPK_INNER__: Hook; __TANPK_INNER_SIT__: SitHook };
const skipTime = (page: Page, seconds: number) =>
  page.evaluate((s) => (globalThis as Hooked).__TANPK_INNER_SIT__.skip(s), seconds);
const tones = (page: Page) =>
  page.evaluate(() => (globalThis as Hooked).__TANPK_INNER_SIT__.tones());
const state = (page: Page) => page.evaluate(() => (globalThis as Hooked).__TANPK_INNER__.state());
const sound = (page: Page) => page.evaluate(() => (globalThis as Hooked).__TANPK_INNER__.sound());

type Spot = readonly [x: number, z: number];
/**
 * Puts the Wanderer at a place, looking towards another. Every way between them is walked in the
 * unit tests (test/valley.test.ts): these tests are about what happens there.
 */
const stand = (page: Page, [x, z]: Spot, [toX, toZ]: Spot) =>
  page.evaluate(([x, z, facing]) => (globalThis as Hooked).__TANPK_INNER__.stand(x, z, facing), [
    x,
    z,
    Math.atan2(x - toX, z - toZ),
  ] as const);
/** The one thing that can be done now. */
const prompt = (page: Page) => page.locator('.act').getByRole('button');
const chapter = (page: Page) =>
  page.evaluate((key) => {
    const { data } = JSON.parse(localStorage.getItem(key) ?? '{}') as {
      data?: { chapter?: Record<string, unknown> };
    };
    return data?.chapter;
  }, SAVE_KEY);
/** Three crystals have the same prompt: this waits until it's about the right one. */
const atHand = (page: Page, thing: string) =>
  expect.poll(async () => (await state(page)).near, SOON).toBe(thing);
/** Does what's at hand, once that's what the prompt says. */
const act = async (page: Page, name: RegExp) => {
  await expect(prompt(page)).toHaveText(name, SOON);
  // A phone's walk is laid out for a finger until a mouse moves, and then the prompt moves too.
  await prompt(page).hover();
  await prompt(page).click();
};
/** From the walk, by its menu. */
const toTitle = async (page: Page) => {
  await button(page, 'Menu').click();
  await button(page, 'Back to the title').click();
  await phase(page, 'main-menu');
};
/** What's saved of sitting down. A walk of more than a minute has a line there too: not these. */
const written = (page: Page) =>
  page.evaluate((key) => {
    const { data } = JSON.parse(localStorage.getItem(key) ?? '{}') as {
      data?: { sessions?: Written[]; reflections?: Record<string, string>[] };
    };
    return {
      sessions: (data?.sessions ?? []).filter(({ kind }) => kind !== 'walk'),
      reflections: data?.reflections ?? [],
    };
  }, SAVE_KEY);
interface Written {
  kind: string;
  seconds: number;
  completed: boolean;
}
/** The seconds that are left, as the screen has it: "1:05". */
const timeLeft = async (page: Page) => {
  const [minutes, seconds] = (await page.locator('.time').innerText()).match(/\d+/g)!.map(Number);
  return minutes! * 60 + seconds!;
};
/** The seats, and a place beside each of them. */
const STONE = { at: [-15.9, -86.4], to: [-14.6, -87] } as const;
const JETTY = { at: [-2.4, -80.1], to: [-0.96, -79.74] } as const;
const AT_THE_RIVER = {
  area: 'river',
  visited: ['shore', 'path', 'river'],
  lines: ['shore', 'path', 'river', 'stones', 'light', 'falls'],
};
const POOL = { at: [9.6, -140.6], to: [9, -142.4] } as const;
const AT_THE_FALLS = {
  area: 'falls',
  visited: ['shore', 'path', 'river', 'falls'],
  fragments: ['boat', 'letter'].map((id) => ({ id, on: '2026-12-25T08:00:00.000Z' })),
  stones: true,
  light: true,
  lines: ['shore', 'path', 'river', 'stones', 'light', 'falls'],
};
/** A walk that's already under way. */
const FOUND = '2026-12-25T08:00:00.000Z';
const seed = (page: Page, more: object, rest: object = {}) =>
  page.addInitScript(
    ([key, saved]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
    },
    [
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        updatedAt: FOUND,
        data: {
          chapter: {
            begun: FOUND,
            area: 'shore',
            visited: ['shore'],
            fragments: [],
            stones: false,
            light: false,
            lines: ['shore', 'path', 'river', 'falls'],
            ...more,
          },
          ...rest,
        },
      }),
    ] as const,
  );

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
  // A panel that is still fading in has pale text for a moment.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
        .map((animation) => animation.finished.catch(() => undefined)),
    ).then(() => undefined),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.target.join(' ')})`);
}

/** Nobody should hear the tests: everything plays, but not out of the speakers. */
const mute = (page: Page) =>
  page.addInitScript(() => {
    if (typeof AudioNode === 'undefined') return;
    const connect = AudioNode.prototype.connect as (...args: unknown[]) => unknown;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      return args[0] instanceof AudioDestinationNode ? args[0] : connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;
  });

/** A finger on something, at a part of its width and height. */
const finger = (
  page: Page,
  selector: string,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  [x, y]: [number, number],
  id = 7,
) =>
  page.locator(selector).evaluate(
    (el, { type, x, y, id }) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      el.dispatchEvent(
        new PointerEvent(type, {
          pointerId: id,
          pointerType: 'touch',
          bubbles: true,
          clientX: left + x * width,
          clientY: top + y * height,
        }),
      );
    },
    { type, x, y, id },
  );

/** A browser without WebGL 2. */
const noWebGL = (page: Page) =>
  page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: never[]) {
      return args[0] === 'webgl2' ? null : (get as (...a: never[]) => unknown).apply(this, args);
    } as typeof get;
  });

/** Takes the graphics memory away, as a browser does when it runs short. */
const loseContext = (page: Page) =>
  journey(page)
    .locator('canvas')
    .evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(),
    );

test.describe('the game', () => {
  test.use({ baseURL: FIXTURE_URL });

  test.beforeEach(async ({ page, browserName }) => {
    test.slow();
    if (browserName === 'chromium') await page.setViewportSize({ width: 800, height: 500 });
    await mute(page);
    await page.addInitScript(() => {
      Object.assign(globalThis, { __TANPK_INNER_SKETCH__: true });
    });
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
    // The keys go to the scene at once, and its name says what they do.
    await expect(scene(page)).toBeFocused();
    await expect(scene(page)).toHaveAccessibleName(/^The river\. W, A, S, D to walk/);
    expect(await axe(page)).toEqual([]);
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(scene(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(button(page, 'Menu')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Menu' })).toBeFocused();
    await button(page, 'Back to the title').press('Enter');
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
    // Until then, a picture of the same view stands in for it.
    const still = page.locator('.still img');
    await expect(still).toBeVisible();
    expect(
      await still.evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        return img.naturalWidth;
      }),
    ).toBeGreaterThan(600);
    expect(await axe(page)).toEqual([]);
    await button(page, 'Back to the title').click();
    await phase(page, 'main-menu');

    await button(page, 'Continue').click();
    await phase(page, 'loading-world');
    await expect.poll(() => held.length).toBeGreaterThan(0);
    for (const route of held) await route.continue();
    await phase(page, 'exploring');
  });

  test('the keys look around and walk, Escape pauses, and each hint goes once it’s done', async ({
    page,
    browserName,
  }) => {
    const errors = consoleErrors(page);
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    await button(page, 'Begin').click();
    await phase(page, 'exploring');
    await expect(page.getByText('Awakening Shore')).toBeVisible();
    const look = page.getByText(/^Look around: click the scene/);
    const walk = page.getByText('Walk: W, A, S, D. Hold Shift to hurry');
    // A phone's first hints are for fingers: the first key changes them.
    await page.keyboard.press('KeyQ');
    // How to walk comes first, and doesn't wait for the area's name to go.
    await expect(walk).toBeVisible();
    await expect(look).toBeHidden();

    const start = await state(page);
    await page.keyboard.down('KeyW');
    await expect(walk).toBeHidden(SOON);
    await page.keyboard.up('KeyW');
    const walked = await state(page);
    expect(
      Math.hypot(walked.walker.x - start.walker.x, walked.walker.z - start.walker.z),
    ).toBeGreaterThan(1.5);

    await expect(look).toBeVisible(SOON);
    await page.keyboard.down('ArrowRight');
    await expect(look).toBeHidden(SOON);
    await page.keyboard.up('ArrowRight');
    const turned = await state(page);
    expect(turned.orbit.yaw).not.toBeCloseTo(walked.orbit.yaw, 1);

    // C brings the camera round behind them, all the way.
    await page.keyboard.down('ArrowLeft');
    await expect
      .poll(async () => {
        const { orbit, walker } = await state(page);
        return Math.cos(orbit.yaw - walker.facing);
      }, SOON)
      .toBeLessThan(0.5);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.press('KeyC');
    await expect
      .poll(async () => {
        const { orbit, walker } = await state(page);
        return Math.cos(orbit.yaw - walker.facing);
      }, SOON)
      .toBeGreaterThan(0.999);

    // Escape opens the menu, and closes it: the same press doesn't do both.
    await page.keyboard.press('Escape');
    await phase(page, 'paused');
    const menu = page.getByRole('dialog', { name: 'Paused' });
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await phase(page, 'exploring');
    await expect(scene(page)).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('the page around it is as dark and quiet as the game, and other games keep their paper', async ({
    page,
    browserName,
  }) => {
    const [NIGHT, PAPER] = ['rgb(16, 41, 47)', 'rgb(237, 238, 242)'];
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    const bar = page.locator('.top-bar');
    await expect(bar).toHaveCSS('background-color', NIGHT);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#10292f');
    await button(page, 'Begin').click();
    await phase(page, 'exploring');
    await page.keyboard.press('Escape');
    const menu = page.getByRole('dialog', { name: 'Paused' });
    await expect(menu).toHaveCSS('background-color', NIGHT);
    // Its buttons and links can be read on it.
    expect(await axe(page)).toEqual([]);

    await page.goto('/games/english/vocabulary-challenge/play/');
    await expect(bar).toHaveCSS('background-color', PAPER);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#edeef2');
  });

  test('fingers walk with the stick, look by dragging, and tap for the view behind', async ({
    page,
    browserName,
  }) => {
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    await button(page, 'Begin').click();
    await phase(page, 'exploring');
    const canvas = '.journey canvas';
    const start = await state(page);

    await finger(page, canvas, 'pointerdown', [0.7, 0.4]);
    await finger(page, canvas, 'pointermove', [0.4, 0.4]);
    await finger(page, canvas, 'pointerup', [0.4, 0.4]);
    const yaw = async () => (await state(page)).orbit.yaw;
    await expect.poll(yaw, SOON).toBeGreaterThan(start.orbit.yaw + 0.4);
    await expect(page.getByText('Walk: push the stick on the left')).toBeVisible(SOON);

    // Two fingers that only touch the scene for a moment.
    const { facing } = (await state(page)).walker;
    await page.locator(canvas).evaluate((el) => {
      const touch = (type: string, pointerId: number, clientX: number) =>
        el.dispatchEvent(
          new PointerEvent(type, { pointerId, pointerType: 'touch', clientX, clientY: 200 }),
        );
      touch('pointerdown', 8, 200);
      touch('pointerdown', 9, 260);
      touch('pointerup', 8, 200);
      touch('pointerup', 9, 260);
    });
    await expect.poll(yaw, SOON).toBeCloseTo(facing, 1);

    await finger(page, '.stick', 'pointerdown', [0.5, 0.5]);
    await finger(page, '.stick', 'pointermove', [0.5, 0.1]);
    await expect
      .poll(async () => {
        const { x, z } = (await state(page)).walker;
        return Math.hypot(x - start.walker.x, z - start.walker.z);
      }, SOON)
      .toBeGreaterThan(1);
    await finger(page, '.stick', 'pointerup', [0.5, 0.1]);
    // They stop, and stay where they are.
    const stops = async () => {
      const before = await state(page);
      await page.waitForTimeout(300);
      const { x, z } = (await state(page)).walker;
      return Math.hypot(x - before.walker.x, z - before.walker.z);
    };
    await expect.poll(stops, SOON).toBeLessThan(0.005);
  });

  test('the walk goes from the shore to the falls, with a reload at the river', async ({
    page,
    browserName,
  }) => {
    test.setTimeout(150_000);
    const errors = consoleErrors(page);
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    await button(page, 'Begin').click();
    await phase(page, 'exploring');
    await expect(page.getByText('Awakening Shore')).toBeVisible(SOON);
    // The prompt is a button too, for a finger. On a keyboard it's E.
    const use = async (name: string | RegExp) => {
      await expect(prompt(page)).toHaveCount(1, SOON);
      await expect(prompt(page)).toHaveText(name, SOON);
      if (browserName === 'webkit') await prompt(page).click();
      else await page.keyboard.press('KeyE');
    };
    const skip = async () => {
      await use(/Skip$/);
      await expect.poll(async () => (await state(page)).shot, SOON).toBe('walk');
    };
    const card = (name: string) => page.getByRole('region', { name });

    // The Guide says good morning, once. It comes after 8 seconds of the world's own time, and those
    // take two or three times as long where frames are slow.
    await expect(page.getByText("Good morning. There's no hurry.")).toBeVisible({
      timeout: 45_000,
    });
    expect(await chapter(page)).toMatchObject({ lines: ['shore'] });

    // The stones to the path are still under the water.
    await stand(page, [4.6, -13.6], [3, -17]);
    await use(/Look into the water$/);
    await expect(page.getByText(/^There are flat stones under the water/)).toBeVisible(SOON);

    await stand(page, [5.4, 11.4], [6.8, 10]);
    await use(/Pick up the paper boat$/);
    await phase(page, 'interacting');
    await expect(card('The paper boat')).toContainText('never let it sail');
    await expect(button(page, 'Keep it')).toBeFocused();
    await expect(prompt(page)).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
    // It's saved already, and nothing has opened yet.
    expect(await chapter(page)).toMatchObject({ fragments: [{ id: 'boat' }] });
    expect((await state(page)).shot).toBe('walk');
    await page.keyboard.press('Enter');
    await phase(page, 'exploring');
    await expect(scene(page)).toBeFocused();
    await expect(page.getByText(/the stones come up out of the water/)).toBeVisible(SOON);
    expect((await state(page)).shot).toBe('stones');
    expect(await axe(page)).toEqual([]);
    await skip();

    await stand(page, [-8.6, -29], [-16, -38]);
    await expect(page.getByText('Whispering Path')).toBeVisible(SOON);
    await stand(page, [-20, -42], [-21.2, -41]);
    await use(/Pick up the letter$/);
    await expect(card('The unsent letter')).toBeVisible();
    await button(page, 'Keep it').click();
    await expect(page.getByText(/^The mist lifts/)).toBeVisible(SOON);
    await skip();

    // The Silent Stones, with the sound off: what they say is seen as well as heard.
    // The switch leaves the keys with the walk.
    await page.getByRole('banner').getByRole('button', { name: 'Sound' }).click();
    await expect(scene(page)).toBeFocused();
    await stand(page, [-7.8, -73], [-12, -84]);
    await expect(page.getByText('Flowing River')).toBeVisible(SOON);
    const touch = async (at: Spot, to: Spot, name: string) => {
      await stand(page, at, to);
      await use(new RegExp(`Touch the stone with the ${name}$`));
    };
    const lit = async () => (await state(page)).lit;
    await touch([16.4, -87], [16.2, -85.4], 'ripple');
    await expect.poll(lit, SOON).toEqual(['ripple']);
    await touch([24.2, -87.4], [24.4, -85.6], 'wave');
    await expect.poll(lit, SOON).toEqual([]);
    expect((await sound(page)).played).toContain('wrong');
    await touch([16.4, -87], [16.2, -85.4], 'ripple');
    await expect.poll(lit, SOON).toEqual(['ripple']);
    await touch([20.4, -85.2], [20.4, -83.4], 'leaf');
    await expect.poll(lit, SOON).toEqual(['ripple', 'leaf']);
    await touch([24.2, -87.4], [24.4, -85.6], 'wave');
    await expect(page.getByText(/a bridge of light grows/)).toBeVisible(SOON);
    expect(await chapter(page)).toMatchObject({ stones: true, light: false });

    // A reload comes back to the river, with the stones at rest.
    await page.reload();
    await world(page, 'ready');
    await button(page, 'Continue').click();
    await expect(page.getByText('Flowing River')).toBeVisible(SOON);
    const { walker } = await state(page);
    expect(Math.hypot(walker.x + 7.8, walker.z + 73)).toBeLessThan(0.5);
    await stand(page, [20.4, -85.2], [20.4, -83.4]);
    await page.waitForTimeout(400);
    await expect(prompt(page)).toHaveCount(0);

    // Flowing Light: each crystal is turned until the light goes on to the next.
    const crystals = [
      { id: 'first', at: [43, -92], to: [44, -90.5], times: 3 },
      { id: 'second', at: [37.2, -97.2], to: [36, -98.5], times: 3 },
      { id: 'third', at: [19.4, -97.4], to: [18, -98.5], times: 5 },
    ] as const;
    for (const { id, at, to, times } of crystals) {
      await stand(page, at, to);
      await atHand(page, `crystal-${id}`);
      for (let i = 0; i < times; i += 1) {
        const before = (await state(page)).turns[id]!;
        await use(/Turn the crystal$/);
        await expect.poll(async () => (await state(page)).turns[id], SOON).toBe((before + 1) % 8);
      }
    }
    await expect(page.getByText(/the vines draw back/)).toBeVisible(SOON);
    await skip();

    await stand(page, [8.4, -120.6], [4, -150]);
    await expect(page.getByText('Quiet Falls')).toBeVisible(SOON);
    await stand(page, [-8, -139.2], [-9.4, -140.4]);
    await use(/Pick up the cup$/);
    await expect(card('The empty cup')).toBeVisible();
    await button(page, 'Keep it').click();
    await phase(page, 'exploring');
    expect(await chapter(page)).toMatchObject({
      area: 'falls',
      visited: ['shore', 'path', 'river', 'falls'],
      fragments: [{ id: 'boat' }, { id: 'letter' }, { id: 'cup' }],
      stones: true,
      light: true,
    });
    expect(errors).toEqual([]);
  });

  test('a save that was edited to stand behind closed gates still leads on', async ({
    page,
    browserName,
  }) => {
    await seed(page, { area: 'falls' });
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    await button(page, 'Continue').click();
    await expect(page.getByText('Quiet Falls')).toBeVisible(SOON);
    // The way back down is open: no vines, and nothing to wait for.
    await stand(page, [8, -106.8], [8, -112]);
    await expect(page.getByText('Flowing River')).toBeVisible(SOON);
    await expect(prompt(page)).toHaveCount(0);
    expect(await chapter(page)).toMatchObject({ area: 'river' });
  });

  test('a pause holds a line where it is, and the card too', async ({ page, browserName }) => {
    await seed(page, { fragments: [] });
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    await button(page, 'Continue').click();
    await phase(page, 'exploring');
    await stand(page, [4.6, -13.6], [3, -17]);
    await expect(prompt(page)).toHaveText(/Look into the water$/, SOON);
    await prompt(page).click();
    const line = page.getByText(/^There are flat stones under the water/);
    await expect(line).toBeVisible(SOON);
    const bar = page.getByRole('banner');
    await bar.getByRole('button', { name: 'Pause' }).click();
    await phase(page, 'paused');
    await expect(line).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Resume' }).click();
    await phase(page, 'exploring');
    await expect(line).toBeVisible();

    // Escape pauses from the card as well, and the card is still there afterwards.
    await stand(page, [5.4, 11.4], [6.8, 10]);
    await expect(prompt(page)).toHaveText(/Pick up the paper boat$/, SOON);
    await prompt(page).click();
    await expect(button(page, 'Keep it')).toBeFocused();
    await page.keyboard.press('Escape');
    await phase(page, 'paused');
    await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
    await page.keyboard.press('Escape');
    await phase(page, 'interacting');
    await button(page, 'Keep it').click();
    await phase(page, 'exploring');
  });

  test('there is something to hear on the walk, and the Sound switch and a pause end it', async ({
    page,
    browserName,
  }) => {
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    await button(page, 'Begin').click();
    await phase(page, 'exploring');
    await expect.poll(async () => (await sound(page)).on, SOON).toBe(true);

    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await sound(page)).steps, SOON).toBeGreaterThan(1);
    await page.keyboard.up('KeyW');

    const bar = page.getByRole('banner');
    await bar.getByRole('button', { name: 'Sound' }).click();
    await expect.poll(async () => (await sound(page)).on, SOON).toBe(false);
    await bar.getByRole('button', { name: 'Sound' }).click();
    await expect.poll(async () => (await sound(page)).on, SOON).toBe(true);
    await bar.getByRole('button', { name: 'Pause' }).click();
    await expect.poll(async () => (await sound(page)).on, SOON).toBe(false);
  });

  test.describe('sitting down', () => {
    const heading = (page: Page, name: string) => page.getByRole('heading', { name, level: 2 });
    const line = (page: Page) => page.locator('.sitting .line');
    const pauseMenu = (page: Page) => page.getByRole('dialog', { name: 'Paused' });

    test('River Breathing, by the keyboard: a pause takes no time, and an end is an end', async ({
      page,
      browserName,
    }) => {
      const errors = consoleErrors(page);
      await seed(page, AT_THE_RIVER);
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').press('Enter');
      await phase(page, 'exploring');
      await stand(page, STONE.at, STONE.to);
      await expect(prompt(page)).toHaveText(/Sit down and breathe$/, SOON);
      await page.keyboard.press('KeyE');
      await phase(page, 'meditating');
      await expect(heading(page, 'River Breathing')).toBeFocused();
      await expect(page.getByText('If you feel light-headed, breathe normally.')).toBeVisible();
      expect(await axe(page)).toEqual([]);

      // Not now: nothing has begun, so nothing is written down.
      await button(page, 'Not now').press('Enter');
      await phase(page, 'exploring');
      await expect(scene(page)).toBeFocused();
      expect(await written(page)).toEqual({ sessions: [], reflections: [] });
      await expect.poll(async () => (await state(page)).seated, SOON).toBe(0);

      await expect(prompt(page)).toHaveText(/Sit down and breathe$/, SOON);
      await page.keyboard.press('KeyE');
      const minutes = page.getByRole('group', { name: 'How long' });
      await expect(minutes.getByRole('radio', { name: '2 minutes' })).toBeChecked();
      await minutes.getByRole('radio', { name: '2 minutes' }).press('ArrowLeft');
      await expect(minutes.getByRole('radio', { name: '1 minute' })).toBeChecked();
      // Nobody is shown a clock who hasn't asked for one.
      const clock = page.getByRole('checkbox', { name: 'Show the time left' });
      await expect(clock).not.toBeChecked();
      await clock.press('Space');
      await button(page, 'Begin').press('Enter');

      await expect(page.getByRole('region', { name: 'River Breathing' })).toBeFocused();
      await expect(line(page)).toHaveText('Breathe in');
      await expect(line(page)).toHaveRole('status');
      await expect.poll(async () => (await tones(page)).on, SOON).toBe(true);
      await expect.poll(async () => (await state(page)).seated, SOON).toBe(1);
      expect((await state(page)).shot).toBe('breathing');
      await expect(line(page)).toHaveText('Breathe out', SOON);

      // Escape pauses, and the time stands still for as long as the menu is open.
      await page.keyboard.press('Escape');
      await expect(pauseMenu(page)).toBeVisible();
      await phase(page, 'paused');
      const before = await timeLeft(page);
      expect((await tones(page)).on).toBe(false);
      await skipTime(page, 20);
      await page.waitForTimeout(2500);
      expect(await timeLeft(page)).toBe(before);
      // If the page closed now, this is what it would have been.
      const { sessions } = await written(page);
      expect(sessions).toMatchObject([{ kind: 'breathing', completed: false }]);
      expect(60 - sessions[0]!.seconds - before).toBeLessThanOrEqual(1);
      await page.keyboard.press('Escape');
      await phase(page, 'meditating');
      await expect.poll(() => timeLeft(page), SOON).toBeLessThan(before);

      await button(page, 'End here').press('Enter');
      await phase(page, 'reflecting');
      await expect(heading(page, 'What do you notice now?')).toBeFocused();
      expect((await tones(page)).on).toBe(false);
      expect(await axe(page)).toEqual([]);
      const ended = await written(page);
      expect(ended.sessions).toMatchObject([{ kind: 'breathing', completed: false }]);
      expect(ended.sessions[0]!.seconds).toBeLessThan(40);
      await expect(button(page, 'Save')).toBeDisabled();
      await button(page, 'Go on without saving').press('Enter');
      await phase(page, 'exploring');
      await expect(scene(page)).toBeFocused();
      expect((await written(page)).reflections).toEqual([]);
      await expect.poll(async () => (await state(page)).seated, SOON).toBe(0);
      expect(errors).toEqual([]);
    });

    test('Let It Go: the words go with the leaf, and only the answer can be kept', async ({
      page,
      browserName,
    }) => {
      const errors = consoleErrors(page);
      await seed(page, AT_THE_RIVER, { settings: { showTime: true } });
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      await stand(page, JETTY.at, JETTY.to);
      await expect(prompt(page)).toHaveText(/Sit down and let a leaf go$/, SOON);
      await prompt(page).click();
      await expect(heading(page, 'Let It Go')).toBeFocused();
      const carries = page.getByRole('group', { name: 'What the leaf carries' });
      await expect(carries.getByRole('radio', { name: 'Nothing' })).toBeChecked();
      await carries.getByRole('radio', { name: 'Worry' }).check();
      const secret = 'The talk tomorrow';
      await page.getByRole('textbox', { name: 'A line or two, if you like' }).fill(secret);
      expect(await axe(page)).toEqual([]);
      await button(page, 'Let it go').click();
      await expect(page.getByText(secret)).toBeVisible();
      await expect.poll(async () => (await state(page)).shot, SOON).toBe('drift');

      // The words are gone after a while, and one line at a time comes with the leaf.
      await skipTime(page, 12);
      await expect(page.getByText(secret)).toHaveCount(0);
      for (const [seconds, text] of [
        [16, "You don't have to push. The river does the carrying."],
        [57, 'You can watch it go without following.'],
        [54, "It can still matter. You're just not holding it right now."],
      ] as const) {
        await skipTime(page, seconds);
        await expect(line(page)).toHaveText(text);
      }
      expect(await axe(page)).toEqual([]);
      await skipTime(page, 180);
      await phase(page, 'reflecting');
      await expect(heading(page, 'What are you ready to release today?')).toBeFocused();
      expect((await written(page)).sessions).toEqual([
        { kind: 'leaf', on: expect.any(String), seconds: 180, completed: true },
      ]);
      const answer = page.getByRole('textbox', { name: 'What are you ready to release today?' });
      await answer.fill('  Wanting it to go perfectly.  ');
      await button(page, 'Save').click();
      await phase(page, 'exploring');
      await expect(page.getByText('Saved, in this browser only.')).toBeVisible(SOON);
      const { reflections } = await written(page);
      expect(reflections).toMatchObject([
        { from: 'leaf', word: 'worry', text: 'Wanting it to go perfectly.' },
      ]);
      // Nothing that went with the leaf is anywhere.
      const everything = await page.evaluate(() => JSON.stringify({ ...localStorage }));
      expect(everything).not.toContain(secret);
      expect(errors).toEqual([]);
    });

    test('a page that closes in the middle leaves a session that was ended', async ({
      page,
      browserName,
    }) => {
      await seed(page, AT_THE_RIVER);
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      await stand(page, JETTY.at, JETTY.to);
      await expect(prompt(page)).toHaveText(/Sit down and let a leaf go$/, SOON);
      await prompt(page).click();
      await button(page, 'Let it go').click();
      await skipTime(page, 100);
      await page.reload();
      await world(page, 'ready');
      const { sessions } = await written(page);
      expect(sessions).toMatchObject([{ kind: 'leaf', completed: false }]);
      expect(sessions[0]!.seconds).toBeGreaterThanOrEqual(99);
      expect(sessions[0]!.seconds).toBeLessThan(140);
      // It's behind them: the walk goes on standing.
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      expect((await state(page)).seated).toBe(0);
    });

    test('when the picture is lost, whoever sits there comes back to where they were', async ({
      page,
      browserName,
    }) => {
      // Without motion the words don't fade with every breath, which axe would see.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await seed(page, AT_THE_RIVER, { settings: { showTime: true } });
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      await stand(page, STONE.at, STONE.to);
      await expect(prompt(page)).toHaveText(/Sit down and breathe$/, SOON);
      await prompt(page).click();
      await button(page, 'Begin').click();
      expect(await axe(page)).toEqual([]);
      await skipTime(page, 30);
      await loseContext(page);
      await phase(page, 'paused');
      await expect(page.getByRole('heading', { name: 'The picture stopped' })).toBeVisible();
      await skipTime(page, 30);
      await button(page, 'Carry on').click();
      await phase(page, 'meditating');
      expect(await timeLeft(page)).toBeGreaterThan(50);
      expect(await timeLeft(page)).toBeLessThan(91);
      expect(await state(page)).toMatchObject({ shot: 'breathing', seated: 1 });
      await skipTime(page, 120);
      await phase(page, 'reflecting');
      expect((await written(page)).sessions).toMatchObject([
        { kind: 'breathing', seconds: 120, completed: true },
      ]);
    });

    test('Breathe works from the title, without WebGL 2 and with less motion', async ({ page }) => {
      const errors = consoleErrors(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await noWebGL(page);
      await open(page);
      await world(page, 'unsupported');
      await button(page, 'Breathe').click();
      await phase(page, 'meditating');
      await expect(heading(page, 'River Breathing')).toBeFocused();
      expect(await axe(page)).toEqual([]);
      await button(page, 'Begin').click();
      // The light keeps its size, and the words follow the rhythm all the same.
      const orb = page.locator('.orb');
      const box = await orb.boundingBox();
      await expect(line(page)).toHaveText('Breathe in');
      await skipTime(page, 4);
      await expect(line(page)).toHaveText('Breathe out');
      expect(await orb.boundingBox()).toEqual(box);
      await skipTime(page, 6);
      await expect(line(page)).toHaveText('Breathe in');
      expect(await axe(page)).toEqual([]);
      await skipTime(page, 120);
      await phase(page, 'reflecting');
      await page.getByRole('textbox', { name: 'What do you notice now?' }).fill('Rain outside.');
      await button(page, 'Save').click();
      await phase(page, 'main-menu');
      await expect(
        page.getByRole('status').filter({ hasText: 'Saved, in this browser only.' }),
      ).toBeVisible();
      expect(await written(page)).toMatchObject({
        sessions: [{ kind: 'breathing', seconds: 120, completed: true }],
        reflections: [{ from: 'breathing', text: 'Rain outside.' }],
      });
      expect(await axe(page)).toEqual([]);
      expect(errors).toEqual([]);
    });

    test('the screen stays on for as long as someone sits there, and no longer', async ({
      page,
    }) => {
      await noWebGL(page);
      await page.addInitScript(() => {
        let on = 0;
        const request = () => {
          on += 1;
          return Promise.resolve({ release: () => Promise.resolve(void (on -= 1)) });
        };
        Object.defineProperty(navigator, 'wakeLock', { value: { request } });
        Object.assign(globalThis, { kept: () => on });
      });
      const kept = () =>
        expect.poll(() =>
          page.evaluate(() => (globalThis as unknown as { kept(): number }).kept()),
        );
      await open(page);
      await button(page, 'Breathe').click();
      await kept().toBe(0);
      await button(page, 'Begin').click();
      await kept().toBe(1);
      await page.getByRole('banner').getByRole('button', { name: 'Pause' }).click();
      await kept().toBe(0);
      await page.getByRole('dialog').getByRole('button', { name: 'Resume' }).click();
      await kept().toBe(1);
      await button(page, 'End here').click();
      await phase(page, 'reflecting');
      await kept().toBe(0);
    });

    test('on a phone held sideways, the ways on are always in sight', async ({
      page,
      browserName,
    }) => {
      await page.setViewportSize({ width: 740, height: 340 });
      await seed(page, AT_THE_RIVER);
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      await stand(page, JETTY.at, JETTY.to);
      await act(page, /Sit down and let a leaf go$/);
      const go = button(page, 'Let it go');
      await expect(go).toBeInViewport({ ratio: 1 });
      // What has the focus is never behind them.
      const clock = page.getByRole('checkbox', { name: 'Show the time left' });
      await clock.focus();
      const [low, high] = [await clock.boundingBox(), await go.boundingBox()];
      expect(low!.y + low!.height).toBeLessThanOrEqual(high!.y);
      await expect(clock).toBeInViewport({ ratio: 1 });
      await go.click();
      await button(page, 'End here').click();
      await expect(button(page, 'Go on without saving')).toBeInViewport({ ratio: 1 });
    });

    test('with 200 reflections there’s no room for more, and none of them is lost', async ({
      page,
    }) => {
      const reflections = Array.from({ length: 200 }, (_, i) => ({
        id: `r${i}`,
        on: FOUND,
        from: 'breathing',
        text: `Line ${i}`,
      }));
      await seed(page, {}, { reflections });
      await noWebGL(page);
      await open(page);
      await button(page, 'Breathe').click();
      await button(page, 'Begin').click();
      await skipTime(page, 5);
      await button(page, 'End here').click();
      await expect(page.getByText('This browser already keeps 200 reflections')).toBeVisible();
      await expect(page.getByRole('textbox')).toHaveCount(0);
      expect(await axe(page)).toEqual([]);
      await button(page, 'Go on').click();
      await phase(page, 'main-menu');
      expect((await written(page)).reflections).toHaveLength(200);
    });
  });

  test('the chapter goes on where it was after a reload at every step, to its end', async ({
    page,
    browserName,
  }) => {
    test.setTimeout(240_000);
    const errors = consoleErrors(page);
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    await button(page, 'Begin').click();
    await phase(page, 'exploring');
    /** Closes the page in the middle of whatever is on, and comes back. Everything saved stays. */
    const again = async (area: string, at?: Spot) => {
      const before = await chapter(page);
      expect(before).toMatchObject({ area });
      await page.reload();
      await world(page, 'ready');
      expect(await chapter(page)).toEqual(before);
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      expect(await chapter(page)).toEqual(before);
      const { walker, shot } = await state(page);
      expect(shot).toBe('walk');
      if (at) expect(Math.hypot(walker.x - at[0], walker.z - at[1])).toBeLessThan(0.6);
    };
    await again('shore');

    // With the card open: the boat is theirs already, and its gate is open.
    await stand(page, [5.4, 11.4], [6.8, 10]);
    await act(page, /Pick up the paper boat$/);
    await expect(button(page, 'Keep it')).toBeVisible();
    await again('shore');
    await stand(page, [5.4, 11.4], [6.8, 10]);
    await page.waitForTimeout(400);
    await expect(prompt(page)).toHaveCount(0);

    await stand(page, [-8.6, -29], [-16, -38]);
    await expect(page.getByText('Whispering Path')).toBeVisible(SOON);
    await again('path');
    await stand(page, [-20, -42], [-21.2, -41]);
    await act(page, /Pick up the letter$/);
    await button(page, 'Keep it').click();
    // While the mist lifts.
    await expect.poll(async () => (await state(page)).shot, SOON).not.toBe('walk');
    await again('path');

    await stand(page, [-7.8, -73], [-12, -84]);
    await expect(page.getByText('Flowing River')).toBeVisible(SOON);
    // One stone lit isn't saved: all of them wait for the first again.
    await stand(page, [16.4, -87], [16.2, -85.4]);
    await act(page, /ripple$/);
    await expect.poll(async () => (await state(page)).lit, SOON).toEqual(['ripple']);
    await again('river');
    expect((await state(page)).lit).toEqual([]);
    for (const [at, to, name] of [
      [[16.4, -87], [16.2, -85.4], /ripple$/],
      [[20.4, -85.2], [20.4, -83.4], /leaf$/],
      [[24.2, -87.4], [24.4, -85.6], /wave$/],
    ] as const) {
      await stand(page, at, to);
      const { lit } = await state(page);
      await act(page, name);
      if (lit.length < 2) {
        await expect.poll(async () => (await state(page)).lit.length, SOON).toBe(lit.length + 1);
      }
    }
    await expect.poll(async () => (await chapter(page))?.stones, SOON).toBe(true);
    await again('river');

    for (const [id, at, to, times] of [
      ['first', [43, -92], [44, -90.5], 3],
      ['second', [37.2, -97.2], [36, -98.5], 3],
      ['third', [19.4, -97.4], [18, -98.5], 5],
    ] as const) {
      await stand(page, at, to);
      await atHand(page, `crystal-${id}`);
      for (let i = 0; i < times; i += 1) {
        const before = (await state(page)).turns[id]!;
        await act(page, /Turn the crystal$/);
        await expect.poll(async () => (await state(page)).turns[id], SOON).toBe((before + 1) % 8);
      }
    }
    await expect.poll(async () => (await chapter(page))?.light, SOON).toBe(true);
    await again('river');

    await stand(page, [8.4, -120.6], [4, -150]);
    await expect(page.getByText('Quiet Falls')).toBeVisible(SOON);
    await again('falls');
    // In the middle of the ending: it's behind them, and can be sat down for again.
    await stand(page, POOL.at, POOL.to);
    await act(page, /Sit by the water$/);
    await phase(page, 'chapter-complete');
    await skipTime(page, 10);
    await again('falls');
    expect(await chapter(page)).toMatchObject({
      finished: expect.any(String),
      fragments: [{ id: 'boat' }, { id: 'letter' }],
      stones: true,
      light: true,
    });
    await stand(page, POOL.at, POOL.to);
    await act(page, /Sit by the water$/);
    await skipTime(page, 40);
    await expect(
      page.getByRole('heading', { name: 'What will you leave with the river?' }),
    ).toBeVisible();
    // Nobody ever sat down to breathe, and nothing asked them to.
    expect(await written(page)).toEqual({ sessions: [], reflections: [] });
    expect(errors).toEqual([]);
  });

  test.describe('the ending', () => {
    const ending = (page: Page) => page.getByRole('region', { name: 'The end of the walk' });
    const question = (page: Page) =>
      page.getByRole('heading', { name: 'What will you leave with the river?', level: 2 });

    test('by the keyboard: the way up, the line, the question, and staying a while', async ({
      page,
      browserName,
    }) => {
      const errors = consoleErrors(page);
      await seed(page, AT_THE_FALLS);
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').press('Enter');
      await phase(page, 'exploring');
      await stand(page, POOL.at, POOL.to);
      await expect(prompt(page)).toHaveText(/Sit by the water$/, SOON);
      await page.keyboard.press('KeyE');
      await phase(page, 'chapter-complete');
      await expect(ending(page)).toBeFocused();
      await expect.poll(async () => (await state(page)).shot, SOON).toBe('ending');
      expect(await axe(page)).toEqual([]);
      // It's finished as soon as they sit there, whatever happens next.
      expect(await chapter(page)).toMatchObject({ finished: expect.any(String) });

      const line = ending(page).getByRole('status');
      await skipTime(page, 8);
      await expect.poll(async () => (await state(page)).shot, SOON).toBe('rise');
      await expect(line).toHaveText('');
      // A pause holds the way up where it is.
      await page.keyboard.press('Escape');
      await phase(page, 'paused');
      await skipTime(page, 40);
      await page.keyboard.press('Escape');
      await phase(page, 'chapter-complete');
      await expect(question(page)).toHaveCount(0);
      await expect(line).toHaveText('');
      await skipTime(page, 12);
      await expect(line).toHaveText('Some things become lighter when we stop holding them.');
      expect(await axe(page)).toEqual([]);

      await skipTime(page, 20);
      await expect(question(page)).toBeFocused();
      expect(await axe(page)).toEqual([]);
      await expect(button(page, 'Save')).toBeDisabled();
      const answer = page.getByRole('textbox', { name: 'What will you leave with the river?' });
      await answer.fill('  A little of the hurry. ');
      await expect(button(page, 'Stay a while, without saving')).toBeVisible();
      await expect(button(page, 'Back to the title, without saving')).toBeVisible();
      await button(page, 'Save').press('Enter');
      await expect(
        page.getByRole('status').filter({ hasText: 'Saved, in this browser only.' }),
      ).toBeVisible();
      await expect(answer).toHaveCount(0);
      await expect(button(page, 'Stay a while')).toBeFocused();
      expect(await axe(page)).toEqual([]);
      // The answer is kept. The ending itself is no exercise, and isn't written down as one.
      expect(await written(page)).toMatchObject({
        sessions: [],
        reflections: [{ from: 'ending', text: 'A little of the hurry.' }],
      });

      await page.keyboard.press('Enter');
      await phase(page, 'exploring');
      await expect(scene(page)).toBeFocused();
      await expect.poll(async () => (await state(page)).shot, SOON).toBe('walk');
      await expect.poll(async () => (await state(page)).seated, SOON).toBe(0);
      expect(errors).toEqual([]);
    });

    test('skipped, twice: it’s on Your shelf once, and the walk can still go on', async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await seed(page, AT_THE_FALLS);
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      for (const time of ['first', 'second']) {
        await stand(page, POOL.at, POOL.to);
        await act(page, /Sit by the water$/);
        await button(page, 'Skip').click();
        await expect(question(page), time).toBeFocused();
        await expect.poll(async () => (await state(page)).shot, SOON).toBe('whole');
        await button(page, 'Back to the title').click();
        await phase(page, 'main-menu');
        await button(page, 'Continue').click();
        await phase(page, 'exploring');
      }
      expect((await written(page)).reflections).toEqual([]);
      await page.goto('/shelf/');
      const entry = page.getByRole('listitem').filter({ hasText: 'Inner Journey' });
      const result = entry.locator('[data-field="lastResult"]');
      await expect(result).toHaveText('The River, walked to its beginning');
      expect(await page.evaluate(() => localStorage.getItem('tanpk-play:shelf'))).toMatch(
        /"completions":1\b/,
      );
    });

    test('a lost picture comes back to the same moment of it', async ({ page, browserName }) => {
      await seed(page, AT_THE_FALLS);
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      await stand(page, POOL.at, POOL.to);
      await act(page, /Sit by the water$/);
      await skipTime(page, 21);
      await loseContext(page);
      await phase(page, 'paused');
      await skipTime(page, 40);
      await button(page, 'Carry on').click();
      await phase(page, 'chapter-complete');
      await expect(page.getByText(/^Some things become lighter/)).toBeVisible();
      await expect(question(page)).toHaveCount(0);
      await expect.poll(async () => (await state(page)).shot, SOON).toBe('rise');
      expect((await state(page)).seated).toBe(1);
      await skipTime(page, 10);
      await expect(question(page)).toBeFocused();
    });
  });

  test.describe('the menu and its panels', () => {
    const heading = (page: Page, name: string) =>
      page.getByRole('heading', { name, level: 2, exact: true });
    const answers = [
      { id: 'a', on: '2026-12-23T08:00:00.000Z', from: 'breathing', text: 'Rain outside.' },
      { id: 'b', on: '2026-12-24T08:00:00.000Z', from: 'leaf', word: 'worry', text: 'The talk.' },
    ];
    const sessions = [
      { kind: 'walk', on: '2026-12-23T07:00:00.000Z', seconds: 734 },
      { kind: 'leaf', on: '2026-12-24T08:00:00.000Z', seconds: 95, completed: false },
    ];

    test('M opens the menu and closes it, and Escape goes back one step at a time', async ({
      page,
      browserName,
    }) => {
      const errors = consoleErrors(page);
      await seed(page, AT_THE_RIVER);
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').press('Enter');
      await phase(page, 'exploring');
      await page.keyboard.press('KeyM');
      await phase(page, 'interacting');
      await expect(heading(page, 'Menu')).toBeFocused();
      expect(await axe(page)).toEqual([]);
      await page.keyboard.press('KeyM');
      await phase(page, 'exploring');
      await expect(scene(page)).toBeFocused();

      // The walk stands still behind it.
      await page.keyboard.press('KeyM');
      const { walker } = await state(page);
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(500);
      await page.keyboard.up('KeyW');
      expect((await state(page)).walker).toEqual(walker);
      for (const name of ['Journal', 'Settings']) {
        await button(page, name).press('Enter');
        await expect(heading(page, name)).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(button(page, name)).toBeFocused();
      }
      await page.keyboard.press('Escape');
      await phase(page, 'exploring');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      // A picture that's lost behind it comes back with it.
      await page.keyboard.press('KeyM');
      await button(page, 'Journal').press('Enter');
      await loseContext(page);
      await phase(page, 'paused');
      await button(page, 'Carry on').click();
      await phase(page, 'interacting');
      await expect(heading(page, 'Journal')).toBeVisible();
      await button(page, 'Back').click();
      await button(page, 'Back to the walk').click();
      await phase(page, 'exploring');
      expect(errors).toEqual([]);
    });

    test('the journal keeps what was found and written, and deletes only what it’s told to', async ({
      page,
    }) => {
      const errors = consoleErrors(page);
      await seed(page, AT_THE_FALLS, { reflections: answers, sessions });
      await noWebGL(page);
      await open(page);
      await button(page, 'Journal').click();
      await expect(heading(page, 'Journal')).toBeFocused();
      const part = (name: string) => page.getByRole('region', { name, exact: true });
      await expect(part('Memories').getByRole('heading', { level: 4 })).toHaveText([
        'The paper boat',
        'The unsent letter',
      ]);
      await expect(part('Places').getByRole('listitem')).toHaveText([
        'Awakening Shore',
        'Whispering Path',
        'Flowing River',
        'Quiet Falls',
      ]);
      await expect(part('Walks and sittings').getByRole('listitem')).toContainText([
        'Let It Go',
        'A walk',
      ]);
      await expect(part('Walks and sittings')).toContainText('12 min 14 s');
      expect(await axe(page)).toEqual([]);

      // The newest comes first. Nothing goes without a question.
      const written_ = part('Reflections').getByRole('listitem');
      await expect(written_).toHaveCount(2);
      await expect(written_.first()).toContainText('The talk.');
      await written_.first().getByRole('button', { name: 'Delete' }).press('Enter');
      await expect(page.getByRole('group', { name: 'Delete it for good?' })).toBeVisible();
      await expect(button(page, 'Keep it')).toBeFocused();
      expect(await axe(page)).toEqual([]);
      await page.keyboard.press('Enter');
      await expect(written_).toHaveCount(2);
      await expect(written_.first().getByRole('button', { name: 'Delete' })).toBeFocused();
      await page.keyboard.press('Enter');
      await page.getByRole('group').getByRole('button', { name: 'Delete' }).press('Enter');
      await expect(written_).toHaveCount(1);
      await expect(part('Reflections').getByRole('status')).toHaveText('Deleted.');
      await expect(page.getByRole('heading', { name: 'Reflections' })).toBeFocused();
      expect((await written(page)).reflections).toEqual([answers[0]]);
      await page.keyboard.press('Escape');
      await expect(button(page, 'Journal')).toBeFocused();
      await page.reload();
      await button(page, 'Journal').click();
      await expect(written_).toHaveCount(1);
      expect(errors).toEqual([]);
    });

    test('an empty journal, and About, can be read without the walk', async ({ page }) => {
      await noWebGL(page);
      await open(page);
      await button(page, 'Journal').click();
      await expect(page.getByText('What you pick up on the way comes to lie here.')).toBeVisible();
      await expect(page.getByRole('listitem')).toHaveCount(0);
      expect(await axe(page)).toEqual([]);
      await button(page, 'Back').click();
      await button(page, 'About').click();
      await expect(heading(page, 'About')).toBeFocused();
      await expect(page.getByText("It isn't therapy or medical advice")).toBeVisible();
      for (const maker of ['Kay Lousberg (KayKit)', 'Quaternius', 'Thimras', 'Three.js']) {
        await expect(page.getByRole('link', { name: maker })).toHaveAttribute('href', /^https:/);
      }
      expect(await axe(page)).toEqual([]);
      await button(page, 'Back').click();
      await expect(button(page, 'About')).toBeFocused();
    });

    test('each volume counts at once and is remembered, and nothing plays twice', async ({
      page,
      browserName,
    }) => {
      // Everything that can make a sound on this page.
      await page.addInitScript(() => {
        const all: AudioContext[] = [];
        Object.assign(globalThis, {
          audible: () => all.filter((a) => a.state === 'running').length,
        });
        if (typeof AudioContext === 'undefined') return;
        globalThis.AudioContext = class extends AudioContext {
          constructor(options?: AudioContextOptions) {
            super(options);
            all.push(this);
          }
        };
      });
      const audible = () =>
        page.evaluate(() => (globalThis as unknown as { audible: () => number }).audible());
      await seed(page, AT_THE_RIVER);
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      await expect.poll(async () => (await sound(page)).on, SOON).toBe(true);
      // Each recording once. They come in when they're read.
      const layers = async () => [...(await sound(page)).layers].sort();
      await expect.poll(layers, SOON).toEqual(['birds', 'river']);
      await expect.poll(audible, SOON).toBe(1);

      await button(page, 'Menu').click();
      await button(page, 'Settings').click();
      expect(await axe(page)).toEqual([]);
      const wanted = { master: 0.65, music: 0, ambience: 0.35, effects: 1 };
      const names: Record<Volume, string> = {
        master: 'All sounds',
        music: 'Music',
        ambience: 'River, wind and birds',
        effects: 'Steps, notes and breathing tones',
      };
      for (const volume of Object.keys(names) as Volume[]) {
        const slider = page.getByRole('slider', { name: names[volume], exact: true });
        await slider.fill(String(wanted[volume]));
        await expect(slider).toHaveAttribute('aria-valuetext', `${100 * wanted[volume]}%`);
        expect((await sound(page)).volumes[volume]).toBeCloseTo(wanted[volume]);
      }
      expect((await sound(page)).volumes).toEqual(wanted);

      // The switch is the page's own, in both directions.
      const all = page.getByRole('checkbox', { name: 'Sound on' });
      await all.uncheck();
      await expect.poll(async () => (await sound(page)).on, SOON).toBe(false);
      await expect.poll(audible, SOON).toBe(0);
      await page.getByRole('banner').getByRole('button', { name: 'Sound' }).click();
      await expect(all).toBeChecked();
      await expect.poll(async () => (await sound(page)).on, SOON).toBe(true);

      // A new picture brings its own sound, and the old one's is gone.
      await loseContext(page);
      await button(page, 'Carry on').click();
      await phase(page, 'interacting');
      await expect.poll(async () => (await sound(page)).on, SOON).toBe(true);
      await expect.poll(audible, SOON).toBe(1);
      await expect.poll(layers, SOON).toEqual(['birds', 'river']);
      expect((await sound(page)).volumes).toEqual(wanted);

      await page.reload();
      await button(page, 'Settings').click();
      await expect(page.getByRole('slider', { name: 'Music' })).toHaveValue('0');
      await expect(page.getByRole('slider', { name: 'All sounds' })).toHaveValue('0.65');
    });

    test('the Guide shows where to cross the river, and deep water says it’s deep', async ({
      page,
      browserName,
    }) => {
      const errors = consoleErrors(page);
      await seed(page, { ...AT_THE_RIVER, lines: ['shore', 'path'] });
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      const line = page.getByText(/^Where the river is widest, it is easiest to cross/);
      await expect(line).toBeVisible(SOON);
      expect(await chapter(page)).toMatchObject({ lines: ['shore', 'path', 'river'] });
      await expect(line).toBeHidden(SOON);

      // North of the ford the river is deep: they stop at its edge, and are told why.
      await stand(page, [-10.4, -88.4], [-3, -88]);
      await page.keyboard.down('KeyW');
      await expect(page.getByText(/^It's too deep here\. Flat stones/)).toBeVisible(SOON);
      await page.keyboard.up('KeyW');
      expect((await state(page)).walker.x).toBeLessThan(-6);

      // Straight over the flat stones, they get across.
      await stand(page, [-11.6, -97.4], [0, -97.4]);
      await page.keyboard.down('KeyW');
      await expect.poll(async () => (await state(page)).walker.x, SOON).toBeGreaterThan(-1);
      await page.keyboard.up('KeyW');
      expect(errors).toEqual([]);
    });

    test('less motion and the language change in the middle of the walk', async ({
      page,
      browserName,
    }) => {
      await seed(page, { ...AT_THE_RIVER, lines: ['shore', 'path', 'river'] });
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      await stand(page, STONE.at, STONE.to);
      await expect(prompt(page)).toHaveText(/Sit down and breathe$/, SOON);
      const before = await chapter(page);
      const { walker } = await state(page);
      await button(page, 'Menu').click();
      await button(page, 'Settings').click();
      await expect(journey(page)).toHaveClass(/motion/);
      await page.getByRole('checkbox', { name: 'Less motion' }).check();
      await expect(journey(page)).not.toHaveClass(/motion/);
      await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
      await expect(heading(page, 'Cài đặt')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
      expect(await axe(page)).toEqual([]);
      await button(page, 'Quay lại').click();
      await button(page, 'Trở lại dòng sông').click();
      await phase(page, 'exploring');
      await expect(prompt(page)).toHaveText(/Ngồi xuống/, SOON);
      expect((await state(page)).walker).toEqual(walker);
      expect(await chapter(page)).toEqual(before);

      // From here on, Your shelf has it in Vietnamese.
      await stand(page, [-20, -42], [-21.2, -41]);
      await expect(page.getByText('Lối Thì Thầm')).toBeVisible(SOON);
      await page.goto('/shelf/');
      const result = page
        .getByRole('listitem')
        .filter({ hasText: 'Inner Journey' })
        .locator('[data-field="lastResult"]');
      await expect(result).toHaveText('Dòng sông: trên Lối Thì Thầm');
      await expect(result).toHaveAttribute('lang', 'vi');
    });

    test('starting over asks first, and takes the journal only when told to', async ({
      page,
      browserName,
    }) => {
      const errors = consoleErrors(page);
      const settings = { music: 0.2, quality: 'low' };
      await seed(page, AT_THE_FALLS, { reflections: answers, sessions, settings });
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await button(page, 'Continue').click();
      await phase(page, 'exploring');
      await button(page, 'Menu').click();
      await button(page, 'Settings').click();
      await button(page, 'Start over').click();
      await expect(button(page, 'Keep my walk')).toBeFocused();
      const too = page.getByRole('checkbox', { name: /^Empty the journal too/ });
      await expect(too).not.toBeChecked();
      expect(await axe(page)).toEqual([]);
      await button(page, 'Keep my walk').click();
      await expect(button(page, 'Start over')).toBeFocused();
      expect(await chapter(page)).toMatchObject({ area: 'falls' });

      await button(page, 'Start over').click();
      await button(page, 'Yes, start over').click();
      await phase(page, 'main-menu');
      await expect(
        page.getByRole('status').filter({ hasText: 'The walk begins again at the shore.' }),
      ).toBeVisible();
      expect(await chapter(page)).toBeNull();
      expect((await written(page)).reflections).toEqual(answers);
      await world(page, 'ready');
      await button(page, 'Begin').click();
      await phase(page, 'exploring');
      await expect(page.getByText('Awakening Shore')).toBeVisible(SOON);
      // The boat lies there again, and its gate is closed.
      await stand(page, [5.4, 11.4], [6.8, 10]);
      await act(page, /Pick up the paper boat$/);
      await button(page, 'Keep it').click();
      await phase(page, 'exploring');
      await expect.poll(async () => (await state(page)).shot, SOON).toBe('stones');
      await act(page, /Skip$/);

      await toTitle(page);
      await button(page, 'Settings').click();
      await button(page, 'Start over').click();
      await too.check();
      await button(page, 'Yes, start over').click();
      await expect(
        page.getByRole('status').filter({ hasText: 'and the journal is empty.' }),
      ).toBeVisible();
      expect(await written(page)).toEqual({ sessions: [], reflections: [] });
      await button(page, 'Settings').click();
      await expect(page.getByRole('slider', { name: 'Music' })).toHaveValue('0.2');
      await expect(button(page, 'Start over')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });

  test('the graphics choice counts at once, and is remembered', async ({ page, browserName }) => {
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    const graphics = page.getByRole('combobox', { name: 'Graphics' });
    await button(page, 'Settings').click();
    await expect(graphics).toHaveValue('auto');
    for (const choice of ['medium', 'low']) {
      await graphics.selectOption(choice);
      expect((await state(page)).quality).toBe(choice);
    }
    await page.reload();
    await button(page, 'Settings').click();
    await expect(graphics).toHaveValue('low');
    await world(page, 'ready');
    expect((await state(page)).quality).toBe('low');
  });

  test('a pause stops the drawing completely, until the player resumes', async ({
    page,
    browserName,
  }) => {
    await page.addInitScript(() => {
      const count = window as unknown as { draws: number };
      count.draws = 0;
      if (typeof WebGL2RenderingContext === 'undefined') return;
      const { drawElements, drawElementsInstanced } = WebGL2RenderingContext.prototype;
      WebGL2RenderingContext.prototype.drawElements = function (...args) {
        count.draws += 1;
        drawElements.apply(this, args);
      };
      WebGL2RenderingContext.prototype.drawElementsInstanced = function (...args) {
        count.draws += 1;
        drawElementsInstanced.apply(this, args);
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
    await toTitle(page);
    await loseContext(page);
    await world(page, 'lost');
    await phase(page, 'main-menu');
    await button(page, 'Continue').click();
    await phase(page, 'exploring');
  });

  test('without WebGL 2, the title still works and says what the walk needs', async ({ page }) => {
    const errors = consoleErrors(page);
    await noWebGL(page);
    await open(page);
    await world(page, 'unsupported');
    await expect(page.getByText('The walk needs WebGL 2')).toBeVisible();
    await expect(button(page, 'Begin')).toHaveCount(0);
    await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
    await expect(page.getByText('Chuyến đi cần WebGL 2')).toBeVisible();
    expect(await axe(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('without a graphics chip, the title says that the walk will be slow', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Playwright’s Chromium draws with the processor');
    await open(page);
    await world(page, 'ready');
    await expect(page.getByText('This browser draws without the graphics chip')).toBeVisible();
    await expect(button(page, 'Begin')).toBeVisible();
    expect(await axe(page)).toEqual([]);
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
          pause: () => undefined,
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
      await fits('the area’s name with wider spacing');
      await expect(page.getByText(/^Đi: /)).toBeVisible(SOON);
      await fits('a hint with wider spacing');
      // A thumb on each side, and the longest line and prompt there are.
      await stand(page, [4.6, -13.6], [3, -17]);
      await expect(prompt(page)).toHaveText(/Nhìn xuống nước$/, SOON);
      await prompt(page).click();
      await expect(page.getByText(/^Dưới nước có những phiến đá phẳng/)).toBeVisible(SOON);
      await fits('a long line with wider spacing');
      await stand(page, [5.4, 11.4], [6.8, 10]);
      await expect(prompt(page)).toHaveText(/Nhặt chiếc thuyền giấy$/, SOON);
      await prompt(page).click();
      await expect(button(page, 'Giữ lấy')).toBeVisible();
      await fits('a card with wider spacing');
      await button(page, 'Giữ lấy').click();
      await phase(page, 'exploring');
      await prompt(page).click(); // Skip
      await stand(page, [16.4, -87], [16.2, -85.4]);
      await expect(prompt(page)).toHaveText(/khắc gợn nước$/, SOON);
      await fits('a prompt with wider spacing');
      // Both meditations, with the longest words there are.
      await stand(page, JETTY.at, JETTY.to);
      await expect(prompt(page)).toHaveText(/thả một chiếc lá$/, SOON);
      await fits('the prompt of a seat with wider spacing');
      await prompt(page).click();
      await expect(button(page, 'Thả lá')).toBeVisible();
      await page.getByRole('radio', { name: 'Tiếc nuối' }).check();
      await page.getByRole('textbox').fill('nghiêng '.repeat(62).trim());
      await page.getByRole('checkbox').check();
      await fits('the leaf’s choices with wider spacing');
      await button(page, 'Thả lá').click();
      await expect(page.locator('.carried')).toBeVisible();
      await fits('the leaf’s words with wider spacing');
      await skipTime(page, 140);
      await expect(page.getByText(/^Nó vẫn có thể quan trọng/)).toBeVisible();
      await fits('a line on the river with wider spacing');
      await button(page, 'Dừng ở đây').click();
      await expect(button(page, 'Đi tiếp, không lưu')).toBeVisible();
      await fits('the question with wider spacing');
      await button(page, 'Đi tiếp, không lưu').click();
      await button(page, 'Menu').click();
      await button(page, 'Về màn hình đầu').click();
      await button(page, 'Ngồi thở').click();
      await fits('River Breathing with wider spacing');
      await button(page, 'Bắt đầu').click();
      await expect(page.getByText('Hít vào')).toBeVisible();
      await fits('the light with wider spacing');
      await button(page, 'Dừng ở đây').click();
      await button(page, 'Đi tiếp, không lưu').click();
      await button(page, 'Đi tiếp').click();
      await phase(page, 'exploring');
      await loseContext(page);
      await expect(button(page, 'Đi tiếp')).toBeVisible();
      await fits('the stopped picture with wider spacing');
      await page.getByRole('banner').getByRole('button', { name: 'Tạm dừng' }).click();
      await fits('the pause menu in Vietnamese with wider spacing');
    });

    test('the menu, every panel and the ending fit 320px', async ({ page, browserName }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const word = 'nghiêng '.repeat(62).trim();
      await seed(page, AT_THE_FALLS, {
        reflections: [
          { id: 'a', on: FOUND, from: 'leaf', word: 'expectation', text: word },
          { id: 'b', on: FOUND, from: 'breathing', text: 'n'.repeat(300) },
        ],
        sessions: [{ kind: 'breathing', on: FOUND, seconds: 299, completed: false }],
      });
      await open(page);
      await needsWebGL(page, browserName);
      await world(page, 'ready');
      await page.evaluate(() => document.fonts.ready);
      await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
      await page.addStyleTag({ content: TEXT_SPACING });
      const fits = async (where: string) => {
        const { width, sheet } = await page.evaluate(() => {
          const el = document.querySelector('.sheet');
          return {
            width: document.documentElement.scrollWidth,
            sheet: el ? el.scrollWidth - el.clientWidth : 0,
          };
        });
        expect(width, `${where} scrolls sideways`).toBeLessThanOrEqual(320);
        expect(sheet, `${where} scrolls sideways inside`).toBeLessThanOrEqual(0);
        expect(await textSpills(page), `${where} runs out of its box`).toEqual([]);
        expect(await textCutOff(page), `${where} cut off`).toEqual([]);
      };
      await button(page, 'Nhật ký').click();
      await fits('the journal');
      await button(page, 'Xoá').first().click();
      await fits('the question before deleting');
      await button(page, 'Quay lại').click();
      await button(page, 'Giới thiệu').click();
      await fits('About');
      await button(page, 'Quay lại').click();
      await button(page, 'Đi tiếp').click();
      await phase(page, 'exploring');
      await button(page, 'Menu').click();
      await fits('the menu');
      await button(page, 'Cài đặt').click();
      await fits('the settings');
      await button(page, 'Đi lại từ đầu').click();
      await fits('the question before starting over');
      await button(page, 'Quay lại').click();
      await button(page, 'Trở lại dòng sông').click();
      await phase(page, 'exploring');
      await stand(page, POOL.at, POOL.to);
      await act(page, /Ngồi bên dòng nước$/);
      await skipTime(page, 21);
      await expect(page.getByText(/^Có những điều nhẹ đi/)).toBeVisible();
      await fits('the ending’s line');
      await skipTime(page, 20);
      await page.getByRole('textbox').fill(word);
      await fits('the ending’s question');
      await button(page, 'Lưu').click();
      await fits('the ending’s last words');
    });
  });

  test('in forced colours, the words keep a plain background and the choice still shows', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
    // The words come and go with the breath, and axe would see them fade. Without motion they don't.
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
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
    const menu = button(page, 'Menu');
    expect(await menu.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(canvas);
    await needsWebGL(page, browserName);
    await stand(page, [5.4, 11.4], [6.8, 10]);
    await expect(prompt(page)).toHaveText(/Pick up the paper boat$/, SOON);
    expect(await prompt(page).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(canvas);
    await page.keyboard.press('KeyE');
    const card = page.locator('.journey .panel');
    await expect(card).toBeVisible();
    expect(await card.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');
    expect(await card.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(canvas);
    expect(await axe(page)).toEqual([]);

    await button(page, 'Keep it').click();
    await phase(page, 'exploring');
    await expect(prompt(page)).toHaveText(/Skip$/, SOON);
    await prompt(page).click();
    await stand(page, STONE.at, STONE.to);
    await expect(prompt(page)).toHaveText(/Sit down and breathe$/, SOON);
    await prompt(page).click();
    await expect(button(page, 'Begin')).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await button(page, 'Begin').click();
    const shown = page.locator('.sitting .shown');
    await expect(shown).toHaveText('Breathe in');
    expect(await shown.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(canvas);
    expect(await axe(page)).toEqual([]);
  });

  test('in forced colours, the menu, the panels and the ending keep plain backgrounds', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    const reflections = [{ id: 'a', on: FOUND, from: 'ending', text: 'A little of the hurry.' }];
    await seed(page, AT_THE_FALLS, { reflections });
    await open(page);
    await needsWebGL(page, browserName);
    await world(page, 'ready');
    const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const plain = async (selector: string) => {
      const [colour, image] = await page.locator(selector).evaluate((el) => {
        const { backgroundColor, backgroundImage } = getComputedStyle(el);
        return [backgroundColor, backgroundImage];
      });
      expect(colour, selector).toBe(canvas);
      expect(image, selector).toBe('none');
      expect(await axe(page)).toEqual([]);
    };
    for (const name of ['Journal', 'Settings', 'About']) {
      await button(page, name).click();
      await plain('.sheet');
      await button(page, 'Back').click();
    }
    await button(page, 'Continue').click();
    await phase(page, 'exploring');
    await button(page, 'Menu').click();
    await plain('.sheet');
    await button(page, 'Back to the walk').click();
    await stand(page, POOL.at, POOL.to);
    await act(page, /Sit by the water$/);
    await skipTime(page, 21);
    await plain('.ending .shown');
    await skipTime(page, 20);
    await plain('.panel');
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

test.describe('the whole world', () => {
  test.use({ baseURL: FIXTURE_URL });

  test('is drawn, and walked in, without an error', async ({ page, browserName }) => {
    test.setTimeout(150_000);
    const long = { timeout: 90_000 };
    const errors = consoleErrors(page);
    if (browserName === 'chromium') await page.setViewportSize({ width: 480, height: 320 });
    await mute(page);
    await open(page);
    await needsWebGL(page, browserName);
    await button(page, 'Settings').click();
    await page.getByRole('combobox', { name: 'Graphics' }).selectOption('low');
    await button(page, 'Back').click();
    await expect(journey(page)).toHaveAttribute('data-world', 'ready', long);
    await button(page, 'Begin').click();
    await phase(page, 'exploring');
    const drawn = await page.evaluate(() => (globalThis as Hooked).__TANPK_INNER__.info());
    expect(drawn.triangles).toBeGreaterThan(50_000);
    expect(drawn.calls).toBeLessThan(150);

    const { walker } = await state(page);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).walker.z, long).not.toBe(walker.z);
    await page.keyboard.up('KeyW');
    expect(errors).toEqual([]);
  });
});

test('on the live site, Inner Journey is a tryout, without what only tests and previews have', async ({
  page,
}) => {
  await page.goto('/games/mindfulness/');
  await page.getByRole('link', { name: 'Inner Journey', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inner Journey');
  await expect(page.getByText("This game isn't finished yet")).toBeVisible();
  await page.getByRole('link', { name: 'Try Inner Journey' }).click();
  await expect(page).toHaveURL(new RegExp(`${INNER_PLAY}$`));
  await expect(page.getByRole('heading', { name: 'Inner Journey', level: 2 })).toBeVisible();
  await expect(button(page, 'Begin')).toBeVisible();
  // The line about speed is for previews (Speed.svelte).
  await page.goto(`${INNER_PLAY}#speed`);
  await page.reload();
  await expect(button(page, 'Begin')).toBeVisible();
  await expect(page.getByText(/\d fps/)).toHaveCount(0);
  const hooks = await page.evaluate(() =>
    Object.keys(globalThis).filter((key) => key.startsWith('__TANPK_INNER')),
  );
  expect(hooks).toEqual([]);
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
  await expect(entry.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', INNER_PLAY);
});
