/**
 * The play shell's pause rules, without any DOM of its own, so they can be tested.
 *
 * A game is paused when the player presses Pause, when the tab is hidden, and when the page
 * is being left (`pagehide`). Pausing is when a game saves, so leaving always pauses again,
 * even if the game was already paused. A hidden tab never resumes by itself: the player
 * comes back to the pause screen and presses Resume.
 */
import type { GameHandle } from './types.ts';

export type PauseReason = 'player' | 'hidden' | 'leaving';

export interface PauseState {
  paused: boolean;
  reason?: PauseReason;
}

export interface PauseController {
  readonly state: PauseState;
  pause(reason: PauseReason): void;
  resume(): void;
  subscribe(listener: (state: PauseState) => void): () => void;
}

export function createPauseController(game: Pick<GameHandle, 'pause' | 'resume'>): PauseController {
  let state: PauseState = { paused: false };
  const listeners = new Set<(state: PauseState) => void>();
  const set = (next: PauseState) => {
    state = next;
    for (const listener of listeners) listener(state);
  };

  return {
    get state() {
      return state;
    },
    pause(reason) {
      if (state.paused) {
        // Already paused: only leaving the page needs another save.
        if (reason === 'leaving') game.pause();
        return;
      }
      try {
        game.pause();
      } finally {
        set({ paused: true, reason });
      }
    },
    resume() {
      if (!state.paused) return;
      try {
        game.resume();
      } finally {
        set({ paused: false });
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** The page events the shell listens to. In the browser, pass `document` and `window`. */
export interface PageEvents {
  document: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>;
  window: Pick<Window, 'addEventListener' | 'removeEventListener'>;
}

/** Pauses on a hidden tab and on leaving the page. Returns a function that stops listening. */
export function bindPageLifecycle(controller: PauseController, page: PageEvents): () => void {
  const onVisibility = () => {
    if (page.document.visibilityState === 'hidden') controller.pause('hidden');
  };
  const onPageHide = () => controller.pause('leaving');

  page.document.addEventListener('visibilitychange', onVisibility);
  page.window.addEventListener('pagehide', onPageHide);
  return () => {
    page.document.removeEventListener('visibilitychange', onVisibility);
    page.window.removeEventListener('pagehide', onPageHide);
  };
}
