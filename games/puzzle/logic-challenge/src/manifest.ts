import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'logic-challenge',
  category: 'puzzle',
  slug: 'logic-challenge',
  title: 'Logic Challenge',
  pitch: 'One missing piece per grid. Find the rule, then break your own record.',
  status: 'workshop',
  difficulty: { level: 2, label: 'Gets harder each grid' },
  playtime: { minutes: 3, per: 'grid' },
  tech: 'dom',
  howToPlay: [
    'Each grid follows a hidden rule, and one piece is missing.',
    'Pick the piece that completes the grid.',
    'Grids get harder as you go. Try to beat your best run.',
  ],
  learns: [
    'Spotting patterns and rules quickly',
    'Checking an idea against all the evidence before you commit',
  ],
  releasedOn: '2026-12-20',
  art,
  storageVersion: 1,
};

export default manifest;
