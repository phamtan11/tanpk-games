/**
 * Inner Journey, as the play page loads it (docs/technical-architecture.md §4): a Svelte app, with
 * the 3D world in a chunk of its own that loads once the title is up (src/world). Saved data is
 * storageVersion 1, so there's no migration yet. Be Vietnam Pro comes with the portal;
 * Philosopher, with its Vietnamese subset, is the game's own.
 */
import '@fontsource/philosopher/700.css';
import './ui/journey.css';
import { mount as mountSvelte, unmount } from 'svelte';
import type { GameHandle, MountGame } from '@tanpk-games/platform';
import App from './ui/App.svelte';
import { Session } from './ui/session.svelte.ts';

export const mount: MountGame = (el, ctx) => {
  const session = new Session(ctx);
  const app = mountSvelte(App, { target: el, props: { session } });
  const handle: GameHandle = {
    pause: () => session.pause(),
    resume: () => session.resume(),
    destroy() {
      session.destroy();
      void unmount(app);
    },
  };
  return handle;
};
