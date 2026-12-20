/**
 * A test game, in plain DOM, that uses every part of the platform contract: saved data with a
 * migration, settings, pause and resume, report, exit and the seeded random generator.
 * e2e/play.spec.ts drives it through the real play page.
 */
import {
  createRng,
  isRecord,
  type GameHandle,
  type Migrate,
  type MountGame,
} from '@tanpk-games/platform';

interface Saved {
  clicks: number;
  ticks: number;
}

/** Saved data is untrusted: the player can edit it. Check it before using it. */
function parseSaved(data: unknown): Saved | undefined {
  if (!isRecord(data)) return undefined;
  const { clicks, ticks } = data;
  return typeof clicks === 'number' && typeof ticks === 'number' ? { clicks, ticks } : undefined;
}

/** Version 1 saved `{ count }`. Version 2 saves `{ clicks, ticks }`. */
export const migrate: Migrate = (fromVersion, data) => {
  if (fromVersion === 1 && isRecord(data) && typeof data.count === 'number') {
    return { clicks: data.count, ticks: 0 } satisfies Saved;
  }
  throw new Error(`Can't upgrade fixture data from version ${fromVersion}`);
};

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text: string,
  attributes: Record<string, string> = {},
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = text;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function stat(label: string, name: string): [HTMLParagraphElement, HTMLOutputElement] {
  const output = element('output', '', { [`data-${name}`]: '' });
  const line = element('p', `${label}: `);
  line.append(output);
  return [line, output];
}

const TICK_MS = 200;

export const mount: MountGame = (el, ctx) => {
  const saved = parseSaved(ctx.storage.load());
  let clicks = saved?.clicks ?? 0;
  let ticks = saved?.ticks ?? 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const root = element('section', '', { 'data-fixture': '', 'data-state': 'running' });
  const [clicksLine, clicksOut] = stat('Clicks', 'clicks');
  const [ticksLine, ticksOut] = stat('Ticks', 'ticks');
  const [soundLine, soundOut] = stat('Sound', 'sound');
  const [rngLine, rngOut] = stat('Seeded number', 'rng');
  const add = element('button', 'Add one', { type: 'button' });
  const finish = element('button', 'Finish', { type: 'button' });
  const exit = element('button', 'Exit', { type: 'button' });
  root.append(element('h2', 'Fixture game'), clicksLine, ticksLine, soundLine, rngLine);
  root.append(add, finish, exit);
  el.append(root);

  const save = () => ctx.storage.save({ clicks, ticks } satisfies Saved);
  const render = () => {
    clicksOut.value = String(clicks);
    ticksOut.value = String(ticks);
  };
  const showSound = (sound: boolean) => {
    soundOut.value = sound ? 'on' : 'off';
  };
  const start = () => {
    timer = setInterval(() => {
      ticks += 1;
      render();
    }, TICK_MS);
    root.dataset.state = 'running';
  };
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    root.dataset.state = 'paused';
  };

  rngOut.value = String(createRng('fixture-game').int(1, 1000));
  showSound(ctx.getSettings().sound);
  const stopListening = ctx.onSettingsChange((settings) => showSound(settings.sound));

  add.addEventListener('click', () => {
    clicks += 1;
    render();
    save();
  });
  finish.addEventListener('click', () => {
    ctx.report({ completed: true, score: clicks, summary: `${clicks} clicks` });
  });
  exit.addEventListener('click', () => ctx.exit());

  render();
  start();

  const handle: GameHandle = {
    pause() {
      stop();
      save();
    },
    resume() {
      start();
    },
    destroy() {
      stop();
      stopListening();
      root.remove();
    },
  };
  return handle;
};
