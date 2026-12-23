import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'logic-challenge',
  category: 'puzzle',
  slug: 'logic-challenge',
  title: 'Logic Challenge',
  pitch: 'One missing piece per grid. Find the rule, then break your own record.',
  status: 'workshop',
  difficulty: { level: 2, label: 'Starts easy, climbs as you win' },
  playtime: { minutes: 6, per: 'round' },
  tech: 'dom',
  howToPlay: [
    'Every row of a grid follows the same rules, and one piece is missing.',
    'Pick the piece that fits every row and column, not just one.',
    'Grids get harder as you win and easier when you miss. Ten grids make a round.',
  ],
  learns: [
    'Spotting the rule behind a pattern',
    'Checking an idea against all the evidence before you commit',
  ],
  releasedOn: '2026-12-20',
  art,
  storageVersion: 1,
};

export default manifest;
