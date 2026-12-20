/**
 * The games on the shelf. Adding a game is one entry here: the home page, the all-games page,
 * its category page and its own detail page all come from this list.
 *
 * Pages import only manifests (metadata), never game code. `load` arrives with the play page
 * in milestone M3, for games whose status is "playable".
 *
 * Order matters: within playable games and within workshop games, the shelf follows it.
 */
import type { GameManifest, MountGame } from '@tanpk-games/platform';
import emSimulator from '@tanpk-games/em-simulator/manifest';
import logicChallenge from '@tanpk-games/logic-challenge/manifest';
import meetingEnglish from '@tanpk-games/meeting-english/manifest';
import releasePlanner from '@tanpk-games/release-planner/manifest';
import vocabularyChallenge from '@tanpk-games/vocabulary-challenge/manifest';

export interface RegistryEntry {
  manifest: GameManifest;
  load?: () => Promise<{ mount: MountGame }>;
}

export const registry: readonly RegistryEntry[] = [
  { manifest: vocabularyChallenge },
  { manifest: emSimulator },
  { manifest: logicChallenge },
  { manifest: meetingEnglish },
  { manifest: releasePlanner },
];
