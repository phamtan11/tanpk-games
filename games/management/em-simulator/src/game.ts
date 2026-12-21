/**
 * Engineering Manager Simulator, as the play page loads it (docs/technical-architecture.md §4):
 * a Svelte app over the rules in src/logic. Saved data is storageVersion 1, so there's no
 * migration yet.
 */
import '@fontsource/familjen-grotesk/700.css';
import './ui/game.css';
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
