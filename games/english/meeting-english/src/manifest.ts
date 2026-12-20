import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'meeting-english',
  category: 'english',
  slug: 'meeting-english',
  title: 'Meeting English',
  pitch: 'Disagree politely, push back on a deadline, close a meeting well.',
  status: 'workshop',
  difficulty: { level: 2, label: 'Medium' },
  playtime: { minutes: 8, per: 'meeting' },
  tech: 'dom',
  howToPlay: [
    'Join a meeting that plays out line by line.',
    'When it is your turn, choose what to say.',
    'See how the room reacts, and which phrases would have worked better.',
  ],
  learns: [
    'Phrases for disagreeing politely and pushing back',
    'Opening, steering and closing a meeting in English',
  ],
  releasedOn: '2026-12-20',
  art,
  storageVersion: 1,
};

export default manifest;
