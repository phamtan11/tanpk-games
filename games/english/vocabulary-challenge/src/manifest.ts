import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'vocabulary-challenge',
  category: 'english',
  slug: 'vocabulary-challenge',
  title: 'Vocabulary Challenge',
  pitch:
    'Ten words a round, each one in a real work sentence. Miss a word and it comes back until it sticks.',
  status: 'workshop',
  difficulty: { level: 1, label: 'Starts easy, adapts to you' },
  playtime: { minutes: 5, per: 'round' },
  tech: 'dom',
  howToPlay: [
    'Read a real work sentence and pick the word that fits, or the meaning that matches.',
    'A round is ten words: new ones, and ones that are due for review.',
    'Miss a word and it comes back in a later round, until you know it.',
  ],
  learns: [
    'Words for meetings, code reviews and incidents, at B1 to B2 level',
    'Which words go together, like "raise a concern" or "meet a deadline"',
    'Using a word yourself, not only recognising it',
  ],
  releasedOn: '2026-12-20',
  art,
  storageVersion: 1,
};

export default manifest;
