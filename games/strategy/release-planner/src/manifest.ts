import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'release-planner',
  category: 'strategy',
  slug: 'release-planner',
  title: 'Release Planner',
  pitch: 'Fit features, people and risk into a six-week cycle. Something has to give.',
  status: 'workshop',
  difficulty: { level: 3, label: 'Hard' },
  playtime: { minutes: 12, per: 'session' },
  tech: 'dom',
  howToPlay: [
    'Plan a six-week release with a small team.',
    'Pick the features, assign the people and decide which risks to take.',
    'Then watch the weeks play out, and see what actually shipped.',
  ],
  learns: ['Trading scope, time and quality', 'Planning for risk instead of hoping'],
  releasedOn: '2026-12-20',
  art,
  storageVersion: 1,
};

export default manifest;
