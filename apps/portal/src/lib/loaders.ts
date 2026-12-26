/**
 * How the play page loads each game's code, by manifest id. Each loader is a dynamic import,
 * so Vite puts every game in its own chunk (game.<hash>.js) and only its play page fetches it.
 * Every game with a play page needs a loader: apps/portal/test/registry.test.ts checks.
 *
 * This file is imported by the play page's script, so it must not import manifests (their art
 * would end up in the browser bundle).
 */
import type { GameModule } from '@tanpk-games/platform';

export type GameLoader = () => Promise<GameModule>;

const loaders = new Map<string, GameLoader>([
  ['vocabulary-challenge', () => import('@tanpk-games/vocabulary-challenge/game')],
  ['em-simulator', () => import('@tanpk-games/em-simulator/game')],
  ['logic-challenge', () => import('@tanpk-games/logic-challenge/game')],
  ['kingdom-advisor', () => import('@tanpk-games/kingdom-advisor/game')],
  ['inner-journey', () => import('@tanpk-games/inner-journey/game')],
]);

// A tryout for previews only (registry.ts, `tryout: 'previews'`) gets its loader inside
// `if (__TANPK_PREVIEW__)`, so the live site's build leaves its code out.

// Private games (registry.ts): only the owner's build and the e2e build contain their code.
if (__TANPK_PRIVATE__) {
  loaders.set('poker', () => import('@tanpk-games/poker/game'));
}

if (__TANPK_E2E__) {
  loaders.set('fixture-game', () => import('@tanpk-games/fixture-game/game'));
}

export function loaderFor(id: string): GameLoader | undefined {
  return loaders.get(id);
}
