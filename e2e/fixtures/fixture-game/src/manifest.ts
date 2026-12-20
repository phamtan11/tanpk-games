import type { GameManifest } from '@tanpk-games/platform';

/**
 * The fixture game exists only in the e2e build (TANPK_E2E=1). It gets a detail page and a play
 * page there, but it is never listed on the shelf and never deployed.
 */
const manifest: GameManifest = {
  id: 'fixture-game',
  category: 'puzzle',
  slug: 'fixture-game',
  title: 'Fixture game',
  pitch: 'A test game that uses every part of the platform contract.',
  status: 'playable',
  difficulty: { level: 1, label: 'Easy' },
  playtime: { minutes: 1, per: 'round' },
  tech: 'dom',
  howToPlay: ['Press Add one.', 'Press Finish to report a result.'],
  releasedOn: '2026-12-20',
  art: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 250">
<rect class="overprint" x="340" y="65" width="120" height="120" fill="var(--blue)"/>
</svg>`,
  // Version 2, so that e2e tests can check a migration from version 1.
  storageVersion: 2,
};

export default manifest;
