/**
 * The games on the shelf. Adding a game is one entry here: the home page, the all-games page,
 * its category page and its own detail page all come from this list. A playable game also
 * needs a loader in lib/loaders.ts, for its play page, and so does a workshop game marked
 * `tryout`.
 *
 * Pages import only manifests (metadata), never game code.
 *
 * Order matters: within playable games and within workshop games, the shelf follows it.
 */
import type { GameManifest } from '@tanpk-games/platform';
import emSimulator from '@tanpk-games/em-simulator/manifest';
import fixtureGame from '@tanpk-games/fixture-game/manifest';
import logicChallenge from '@tanpk-games/logic-challenge/manifest';
import meetingEnglish from '@tanpk-games/meeting-english/manifest';
import releasePlanner from '@tanpk-games/release-planner/manifest';
import vocabularyChallenge from '@tanpk-games/vocabulary-challenge/manifest';

export interface RegistryEntry {
  manifest: GameManifest;
  /**
   * A workshop game whose play code is ready to try. Workshop builds (pull request previews and
   * the e2e build) give it a play page, so it can be played and reviewed before release.
   * Production never does: there, only `status: 'playable'` games have play pages.
   */
  tryout?: boolean;
}

export const registry: readonly RegistryEntry[] = [
  { manifest: vocabularyChallenge, tryout: true },
  { manifest: emSimulator },
  { manifest: logicChallenge },
  { manifest: meetingEnglish },
  { manifest: releasePlanner },
];

/**
 * Every game that gets its own pages: detail, play, social image, and a line on Your shelf.
 * That is the registry, plus the test fixture game in the e2e build only. The fixture is never
 * listed with the other games, so the listing pages are the same in both builds.
 */
export const routedGames: readonly RegistryEntry[] = __TANPK_E2E__
  ? [...registry, { manifest: fixtureGame }]
  : registry;

/** Whether a build gives this game a play page: always when playable, a tryout in workshop builds. */
export function hasPlayPage(entry: RegistryEntry, workshop: boolean = __TANPK_WORKSHOP__): boolean {
  return entry.manifest.status === 'playable' || (workshop && entry.tryout === true);
}
