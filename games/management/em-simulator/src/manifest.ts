import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'em-simulator',
  category: 'management',
  slug: 'engineering-manager-simulator',
  title: 'Engineering Manager Simulator',
  pitch:
    'Run one team through the weeks before a launch. Every choice moves trust, delivery and morale.',
  status: 'workshop',
  difficulty: { level: 2, label: 'Medium' },
  playtime: { minutes: 15, per: 'week' },
  tech: 'dom',
  howToPlay: [
    'Each week brings four situations with your team, your boss and your client.',
    'Choose what to do. Every choice moves trust, delivery, morale and stakeholder confidence.',
    'Some choices come back days later. On Friday, the retro shows what your week added up to.',
  ],
  learns: [
    'Giving feedback that lands (situation, behaviour, impact)',
    'Coaching people to their own answer instead of fixing it for them',
    "Delegating, handling conflict and protecting the team's focus",
  ],
  releasedOn: '2026-12-20',
  featured: true,
  art,
  storageVersion: 1,
};

export default manifest;
