/**
 * The games on the shelf. Adding a game is one entry here: the home page, the all-games page,
 * its category page and its own detail page all come from this list. A playable game also
 * needs a loader in lib/loaders.ts, for its play page, and so does a workshop game marked
 * `tryout` (behind `__TANPK_PREVIEW__` when it's `'previews'`).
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
import poker from '@tanpk-games/poker/manifest';
import releasePlanner from '@tanpk-games/release-planner/manifest';
import vocabularyChallenge from '@tanpk-games/vocabulary-challenge/manifest';

export interface RegistryEntry {
  manifest: GameManifest;
  /**
   * A workshop game that can already be tried: it gets a play page, and its detail page offers
   * "Try <game>". Everywhere else it stays in the workshop (no "New" tag, no Play button on its
   * box) until its status is `playable`. `'previews'`: only on pull request previews and in the
   * e2e build, never on the live site (Poker, until the legal question in its concept is settled).
   */
  tryout?: boolean | 'previews';
}

export const registry: readonly RegistryEntry[] = [
  { manifest: vocabularyChallenge, tryout: true },
  { manifest: emSimulator, tryout: true },
  { manifest: logicChallenge, tryout: true },
  { manifest: poker, tryout: 'previews' },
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

/** Playable games and tryouts have a play page; tryouts for previews only in preview builds. */
export function hasPlayPage(entry: RegistryEntry): boolean {
  if (entry.manifest.status === 'playable' || entry.tryout === true) return true;
  return entry.tryout === 'previews' && __TANPK_PREVIEW__;
}
