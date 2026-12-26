import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'inner-journey',
  category: 'mindfulness',
  slug: 'inner-journey',
  title: 'Inner Journey',
  pitch: 'Walk a quiet river upstream, and leave a few things behind.',
  // Played in either language; the portal's pages about it are in English.
  translations: {
    vi: { pitch: 'Đi ngược một dòng sông yên tĩnh, và để lại vài điều phía sau.' },
  },
  status: 'workshop',
  difficulty: { level: 1, label: 'No way to fail' },
  playtime: { minutes: 15, per: 'session' },
  tech: '3d',
  shell: 'night',
  howToPlay: [
    'Walk where you like. Nothing chases you, and there is no clock.',
    'Pick up what other travellers left behind. Two gentle puzzles open the way upstream.',
    'Sit by the water and breathe if you feel like it. The walk never asks you to.',
  ],
  learns: ['Slowing your breathing on purpose', 'Noticing a thought and letting it pass'],
  releasedOn: '2026-12-25',
  art,
  storageVersion: 1,
};

export default manifest;
