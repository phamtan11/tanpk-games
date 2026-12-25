/**
 * The play page's shell: loads the game's chunk, mounts it with a GameContext, and wires the
 * top bar, the pause menu and the page lifecycle (docs/technical-architecture.md §4).
 * The markup is in pages/games/[category]/[slug]/play.astro and layouts/PlayLayout.astro.
 */
import {
  bindPageLifecycle,
  browserStore,
  createGameStorage,
  createPauseController,
  createSettings,
  isLanguage,
  recordPlayed,
  recordResult,
  type GameContext,
  type GameHandle,
  type Language,
  type PauseController,
  type PauseState,
} from '@tanpk-games/platform';
import { loaderFor } from '../lib/loaders.ts';
import { playStrings, type PlayStrings } from '../lib/play-strings.ts';

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`The play page has no ${selector}`);
  return element;
}

export function startPlayPage(): void {
  const root = find<HTMLElement>('[data-play]');
  const id = root.dataset.gameId ?? '';
  const version = Number(root.dataset.storageVersion);
  const detailUrl = root.dataset.detailUrl ?? '/';
  const title = root.dataset.gameTitle ?? '';
  const { pitchEn, pitchVi } = root.dataset;
  const { lang } = document.documentElement;
  let strings = playStrings(isLanguage(lang) ? lang : 'en', title);

  const titleCard = find<HTMLElement>('[data-title-card]');
  const errorCard = find<HTMLElement>('[data-load-error]');
  const stage = find<HTMLElement>('[data-stage]');
  const pauseButton = find<HTMLButtonElement>('[data-pause]');
  const menu = find<HTMLDialogElement>('[data-pause-menu]');
  const reason = find<HTMLElement>('[data-pause-reason]');
  const notice = find<HTMLElement>('[data-storage-notice]');

  // One notice, the first time a read or write fails; the game keeps its data in memory.
  const store = browserStore(() => {
    notice.textContent = strings.cantSave;
  });
  const settings = createSettings(store, {
    prefersReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    languages: navigator.languages,
  });

  // A game with two languages: the page was built in English, and follows the player's choice.
  if (pitchEn !== undefined && pitchVi !== undefined) {
    let shown: Language = 'en';
    const show = (language: Language) => {
      if (language === shown) return;
      shown = language;
      strings = playStrings(language, title);
      document.documentElement.lang = language;
      document.title = strings.pageTitle;
      find('[data-pitch]').textContent = language === 'vi' ? pitchVi : pitchEn;
      for (const element of document.querySelectorAll<HTMLElement>('[data-shell-word]')) {
        element.textContent = strings[element.dataset.shellWord as keyof PlayStrings];
      }
      if (notice.textContent) notice.textContent = strings.cantSave;
      if (reason.textContent) reason.textContent = strings.away;
    };
    show(settings.get().language);
    settings.subscribe(({ language }) => show(language));
  }

  const soundToggles = document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]');
  const showSound = () => {
    const pressed = String(settings.get().sound);
    for (const toggle of soundToggles) toggle.setAttribute('aria-pressed', pressed);
  };
  for (const toggle of soundToggles) {
    toggle.addEventListener('click', () => settings.set({ sound: !settings.get().sound }));
    // With a mouse, a game that takes keys keeps the focus, as it does in Safari anyway.
    toggle.addEventListener('mousedown', (event) => event.preventDefault());
  }
  settings.subscribe(showSound);
  showSound();

  // A failed chunk can't be imported again in the same page, so retrying reloads it.
  find('[data-retry]').addEventListener('click', () => location.reload());

  /** Set once the game is up: before that, there's nothing to pause. */
  let controller: PauseController | undefined;
  const wirePause = (game: GameHandle) => {
    const controls = createPauseController(game);
    controller = controls;
    const openMenu = (state: PauseState) => {
      reason.textContent = state.reason === 'player' ? '' : strings.away;
      if (!menu.open) menu.showModal();
    };
    controls.subscribe((state) => {
      // Leaving: the game has saved. Don't show the menu as the page goes; pageshow shows it
      // if the page comes back from the back-forward cache.
      if (state.paused && state.reason !== 'leaving') openMenu(state);
      if (!state.paused && menu.open) menu.close();
    });
    // Resume, Escape and the form all close the dialog: closing it resumes the game.
    menu.addEventListener('close', () => {
      if (controls.state.paused) controls.resume();
    });
    addEventListener('pageshow', (event) => {
      if (event.persisted && controls.state.paused) openMenu(controls.state);
    });
    pauseButton.addEventListener('click', () => controls.pause('player'));
    pauseButton.disabled = false;
    bindPageLifecycle(controls, { document, window });
    if (document.visibilityState === 'hidden') controls.pause('hidden');
  };

  const fail = (error: unknown) => {
    console.error('The game failed to load.', error);
    stage.replaceChildren();
    titleCard.hidden = true;
    errorCard.hidden = false;
    find<HTMLElement>('#error-title').focus();
  };

  const load = async () => {
    const loader = loaderFor(id);
    if (!loader) throw new Error(`No loader for game "${id}"`);
    const game = await loader();
    const context: GameContext = {
      storage: createGameStorage({ id, version, migrate: game.migrate, store }),
      getSettings: () => settings.get(),
      onSettingsChange: (listener) => settings.subscribe(listener),
      updateSettings: (changes) => {
        settings.set(changes);
      },
      pause: () => controller?.pause('player'),
      exit: () => location.assign(detailUrl),
      shareUrl: new URL(detailUrl, location.href).href,
      report: (result) => {
        recordResult(store, id, result);
      },
    };
    const handle = await game.mount(stage, context);
    recordPlayed(store, id);
    titleCard.hidden = true;
    wirePause(handle);
  };

  load().catch(fail);
}
