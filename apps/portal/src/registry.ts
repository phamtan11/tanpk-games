/**
 * The games on the shelf. Adding a game is one entry here: the home page, the all-games page,
 * its category page and its own detail page all come from this list. A playable game also
 * needs a loader in lib/loaders.ts, for its play page, and so does a workshop game marked
 * `tryout` (behind `__TANPK_PREVIEW__` when it's `'previews'`). Private games are kept apart, in
 * `privateGames`.
 *
 * Pages import only manifests (metadata), never game code.
 *
 * Order matters: within playable games and within workshop games, the shelf follows it.
 */
import type { GameManifest } from '@tanpk-games/platform';
import emSimulator from '@tanpk-games/em-simulator/manifest';
import fixtureGame from '@tanpk-games/fixture-game/manifest';
import innerJourney from '@tanpk-games/inner-journey/manifest';
import kingdomAdvisor from '@tanpk-games/kingdom-advisor/manifest';
import logicChallenge from '@tanpk-games/logic-challenge/manifest';
import meetingEnglish from '@tanpk-games/meeting-english/manifest';
import poker from '@tanpk-games/poker/manifest';
import releasePlanner from '@tanpk-games/release-planner/manifest';
import vocabularyChallenge from '@tanpk-games/vocabulary-challenge/manifest';

export interface RegistryEntry {
  manifest: GameManifest;
  /**
   * A workshop game that can already be tried: it gets a play page, and its detail page offers
   * "Try <game>". Everywhere else it stays in the workshop (no "New" tag, no Play button on its
   * box) until its status is `playable`. `'previews'`: the same, but only on pull request
   * previews, in the e2e build and in the owner's build. On the live site the game has a detail
   * page and no more (as Inner Journey had while it was built). No game is at the moment.
   */
  tryout?: boolean | 'previews';
}

export const registry: readonly RegistryEntry[] = [
  { manifest: vocabularyChallenge, tryout: true },
  { manifest: emSimulator, tryout: true },
  { manifest: logicChallenge, tryout: true },
  { manifest: kingdomAdvisor, tryout: true },
  { manifest: innerJourney, tryout: true },
  { manifest: meetingEnglish },
  { manifest: releasePlanner },
];

/**
 * Games for the owner alone. They are built only into the owner's own build (`pnpm play:private`,
 * on their machine) and the e2e build, where they get their pages and a line on Your shelf. They
 * are never listed, so the listing pages are the same in every build. The live site and pull
 * request previews have no page for them, no social image and none of their code.
 *
 * Poker is private: the owner plays it alone (docs/poker-concept.md, the legal question).
 */
export const privateGames: readonly RegistryEntry[] = [{ manifest: poker, tryout: true }];

/**
 * Every game that gets its own pages: detail, play, social image, and a line on Your shelf.
 * That is the registry, plus the private games in the owner's build and the e2e build, plus the
 * test fixture game in the e2e build only. Neither is listed with the other games.
 */
export const routedGames: readonly RegistryEntry[] = [
  ...registry,
  ...(__TANPK_PRIVATE__ ? privateGames : []),
  ...(__TANPK_E2E__ ? [{ manifest: fixtureGame }] : []),
];

/** Playable games and tryouts have a play page; tryouts for previews only where those are built. */
export function hasPlayPage(entry: RegistryEntry): boolean {
  if (entry.manifest.status === 'playable' || entry.tryout === true) return true;
  return entry.tryout === 'previews' && __TANPK_PREVIEW__;
}
