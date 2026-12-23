/**
 * Engineering Manager Simulator in the real play page, on the production build. It's in the
 * workshop as a tryout: it has a play page, but the listings don't offer it. A run is saved as
 * its seed, mode and actions, so tests start from runs built with the game's own engine.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  act,
  currentScene,
  newRun,
  options,
  type Mode,
  type RunState,
} from '../games/management/em-simulator/src/logic/run.ts';
import { SIM_DETAIL, SIM_PLAY } from './servers.ts';

const SAVE_KEY = 'tanpk-play:game:em-simulator';

type Option = ReturnType<typeof options>[number];

/**
 * Plays on until `stop` holds, picking from `picks` (by scene id) or else the first free choice
 * that `allow` lets through.
 */
function play(
  seed: number,
  mode: Mode,
  stop: (s: RunState) => boolean,
  picks: Record<string, string> = {},
  allow: (o: Option) => boolean = () => true,
): RunState {
  let s = newRun(seed, mode);
  while (s.phase !== 'ended' && !stop(s)) {
    if (s.phase === 'focus') s = act(s, { type: 'focus', focus: 'one-to-ones' });
    else if (s.phase === 'friday') s = act(s, { type: 'next' });
    else {
      const all = options(s);
      const wanted = all.find(
        (o) => o.choice.id === picks[currentScene(s)?.id ?? ''] && o.affordable,
      );
      const free = all.filter((o) => o.cost === 0);
      const choice = wanted ?? free.find(allow) ?? free[0] ?? all[0];
      s = act(s, { type: 'choose', choice: choice?.choice.id ?? '' });
    }
  }
  return s;
}

/** Opens the play page with this run saved, as if the player had left it there. */
async function openWith(page: Page, run: RunState, endings: string[] = []) {
  const data = { run: { seed: run.seed, mode: run.mode, log: run.log }, endings };
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [SAVE_KEY, JSON.stringify({ v: 1, data, updatedAt: '' })],
  );
  await page.goto(SIM_PLAY);
  await expect(screen(page, 'title')).toBeVisible();
}

function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function axe(page: Page) {
  // Let the meters settle before checking colours.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help}`);
}

const screen = (page: Page, name: string) => page.locator(`[data-sim="${name}"]`);
const meter = (page: Page, name: string) => page.getByRole('meter', { name, exact: true });
const consequence = (page: Page) => page.locator('[data-consequence]');

test('a week can be played by keyboard, with the coach in Mentor mode, then the retro', async ({
  page,
}) => {
  const errors = consoleErrors(page);
  await page.goto(SIM_PLAY);
  await expect(screen(page, 'title')).toBeVisible();
  await expect(page.getByRole('radio', { name: /^Mentor/ })).toBeChecked();
  await expect(page.getByRole('heading', { name: 'Endings found: 0 of 5' })).toBeVisible();
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: 'Start a run' }).click();
  await expect(page.getByRole('heading', { name: 'Pick a focus for the week' })).toBeFocused();
  await expect(page.getByRole('meter', { name: 'Your energy' })).toHaveAttribute(
    'aria-valuetext',
    '4 of 4',
  );
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: /^Invest in 1:1s/ }).click();
  // Week 1 always opens with Linh, and a 1:1 is free with "Invest in 1:1s".
  await expect(page.getByRole('heading', { name: 'Linh goes quiet' })).toBeFocused();
  await expect(meter(page, 'Team trust')).toHaveAttribute('aria-valuenow', '55');
  const oneToOne = page.getByRole('button', { name: /Book a 1:1 with her today/ });
  await expect(oneToOne).toContainText('Costs 1 less this week: Invest in 1:1s');
  await expect(oneToOne).toContainText('Free');
  expect(await axe(page)).toEqual([]);

  await page.keyboard.press('1');
  await expect(page.getByRole('heading', { name: 'What happened' })).toBeFocused();
  await expect(consequence(page)).toContainText('You chose: Book a 1:1 with her today');
  await expect(consequence(page)).toContainText('Team trust +10');
  await expect(consequence(page)).toContainText("Coach's note.");
  await expect(meter(page, 'Team trust')).toHaveAttribute('aria-valuenow', '65');
  expect(await axe(page)).toEqual([]);

  // The rest of the week: the first choice that's affordable, then on.
  for (let step = 0; step < 12; step += 1) {
    if (await screen(page, 'friday').isVisible()) break;
    if (await consequence(page).isVisible()) {
      await page.keyboard.press('Enter');
      continue;
    }
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
    await page.locator('button.choice:enabled').first().click();
  }

  await expect(page.getByRole('heading', { name: 'The week in review' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Key moments' })).toBeVisible();
  await expect(page.locator('[data-moment]').first()).toContainText('What the other choices');
  expect(await axe(page)).toEqual([]);

  await page.getByRole('button', { name: 'Start week 2' }).click();
  await expect(page.getByRole('heading', { name: 'Pick a focus for the week' })).toBeFocused();
  await expect(page.getByText('Week 2, Monday')).toBeVisible();
  expect(errors).toEqual([]);

  // The shelf offers to carry on.
  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Engineering Manager Simulator' });
  await expect(entry).toContainText('Week 2 of 3, Mentor mode');
  await expect(entry.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', SIM_PLAY);
});

test('in forced colours, the meters, the energy and today still show', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
  // High contrast mode drops background colours: fills draw in the text colour, today in the
  // highlight colour.
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(SIM_PLAY);
  await page.getByRole('button', { name: 'Start a run' }).click();
  await page.getByRole('button', { name: /^Invest in 1:1s/ }).click();
  await expect(page.getByRole('heading', { name: 'Linh goes quiet' })).toBeFocused();

  const text = await page.evaluate(() => getComputedStyle(document.body).color);
  const background = (locator: Locator) =>
    locator.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await background(meter(page, 'Team trust').locator('.fill'))).toBe(text);
  expect(await background(meter(page, 'Your energy').locator('.pip.full').first())).toBe(text);
  const days = page.getByRole('list', { name: 'Week 1', exact: true }).getByRole('listitem');
  await expect(days.first()).toHaveAttribute('aria-current', 'step');
  expect(await background(days.first())).not.toBe(await background(days.nth(1)));
});

test('a reload carries on where the player was', async ({ page }) => {
  await page.goto(SIM_PLAY);
  await page.getByRole('radio', { name: /^Real/ }).check();
  await page.getByRole('button', { name: 'Start a run' }).click();
  await page.getByRole('button', { name: /^Protect focus time/ }).click();
  await page.keyboard.press('2');
  // Real mode keeps the notes for Friday.
  await expect(consequence(page)).toContainText("The coach's note waits for the Friday retro.");
  await expect(consequence(page)).not.toContainText("Coach's note.");
  const trust = await meter(page, 'Team trust').getAttribute('aria-valuenow');

  await page.reload();
  await expect(screen(page, 'title')).toContainText('run in progress: week 1 of 3, Real mode');
  await page.getByRole('button', { name: 'Continue week 1' }).click();
  await expect(page.getByText('situation 2 of 4')).toBeVisible();
  await expect(meter(page, 'Team trust')).toHaveAttribute('aria-valuenow', trust ?? '');

  // Starting again asks first, and keeps the run if the player says no.
  await page.reload();
  await page.getByRole('button', { name: 'Start a new run' }).click();
  await expect(page.getByText(/^Start again from week 1\?/)).toBeFocused();
  await page.getByRole('button', { name: 'Keep my run' }).click();
  await expect(page.getByRole('button', { name: 'Continue week 1' })).toBeVisible();
});

test('the retro shows the odds when luck played a part', async ({ page }) => {
  // Moving Linh's tickets in week 1 puts her at risk of leaving. If nothing in week 2 eases it,
  // she has an offer in week 3 (scene 3.4), and a counter-offer works 4 times in 10.
  const picks = { '1.1': 'reassign', '3.4': 'counter-offer' };
  const keepsRisk = (o: Option) => !o.effects.clear.includes('linh_flight_risk');
  const atFriday = (s: RunState) => s.week === 3 && s.phase === 'friday';
  let run: RunState | undefined;
  for (let seed = 1; seed < 200 && !run; seed += 1) {
    const friday = play(seed, 'real', atFriday, picks, keepsRisk);
    if (friday.decisions.some((d) => d.sceneId === '3.4' && d.choiceId === 'counter-offer')) {
      run = friday;
    }
  }
  if (!run) throw new Error('No seed plays the counter-offer');
  await openWith(page, run);
  await page.getByRole('button', { name: 'Continue week 3' }).click();
  await expect(page.getByRole('heading', { name: 'The week in review' })).toBeFocused();
  const offer = page.locator('[data-moment="3.4"]');
  await expect(offer).toContainText('You chose: Talk to Nam about a counter-offer');
  await expect(offer).toContainText(/Luck played a part: this outcome had a (40|60)% chance\./);
  expect(await axe(page)).toEqual([]);
});

test('a run ends with a report, and a key moment can be replayed', async ({ page }) => {
  const errors = consoleErrors(page);
  const run = play(5, 'mentor', (s) => s.week === 3 && s.phase === 'friday');
  await openWith(page, run);
  await page.getByRole('button', { name: 'Continue week 3' }).click();
  await page.getByRole('button', { name: 'See how it ended' }).click();

  await expect(screen(page, 'ended')).toBeVisible();
  const ending = page.getByRole('heading', { level: 2 });
  await expect(ending).toBeFocused();
  await expect(page.getByRole('heading', { name: /^Your style: / })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Endings found: 1 of 5' })).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Your energy' })).toHaveCount(0);
  expect(await axe(page)).toEqual([]);

  // The shelf has the ending.
  const title = (await ending.textContent())?.trim() ?? '';
  await page.goto('/shelf/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Engineering Manager Simulator' });
  await expect(entry).toContainText(`${title}, Mentor mode`);
  await expect(entry.getByRole('link', { name: 'Play again' })).toBeVisible();

  // "What if": back to a key moment, with the ending kept.
  await page.goto(SIM_PLAY);
  await page.getByRole('button', { name: 'See the report' }).click();
  const moment = page.locator('[data-moment]').first();
  await moment.getByText('What the other choices would have done').click();
  await expect(moment.locator('details li').first()).toBeVisible();
  await moment.getByRole('button', { name: /^Replay from here/ }).click();
  await expect(screen(page, 'scene')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'What do you do?' })).toBeVisible();
  await expect(page.locator('[aria-live="polite"]').last()).toContainText('Choose again.');

  await page.reload();
  await expect(page.getByText('Endings found: 1 of 5')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Continue week / })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the detail page offers to try it, while the listings keep it in the workshop', async ({
  page,
}) => {
  await page.goto(SIM_DETAIL);
  await expect(page.getByText(/^In the workshop\. This game isn't finished yet/)).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Try Engineering Manager Simulator' }),
  ).toHaveAttribute('href', SIM_PLAY);

  await page.goto('/games/');
  const box = page.getByRole('listitem').filter({ hasText: 'Engineering Manager Simulator' });
  await expect(box).toContainText('In the workshop');
  await expect(box.getByRole('link', { name: /^Play/ })).toHaveCount(0);
});
