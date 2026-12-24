/**
 * Kingdom Advisor, as the play page loads it (docs/technical-architecture.md §4): a Svelte app
 * over the rules in src/logic. Saved data is storageVersion 1, so there's no migration yet.
 * Be Vietnam Pro comes with the portal; Cormorant Garamond, with its Vietnamese subset, is the
 * game's own.
 */
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600.css';
import './ui/kingdom.css';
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
