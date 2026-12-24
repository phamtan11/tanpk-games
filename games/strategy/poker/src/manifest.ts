import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'poker',
  category: 'strategy',
  slug: 'poker',
  title: 'Poker',
  pitch: 'Four opponents, four styles. Count the odds, read the bets, make the call.',
  status: 'workshop',
  difficulty: { level: 2, label: 'Opponents from easy to hard' },
  playtime: { minutes: 15, per: 'session' },
  tech: 'dom',
  howToPlay: [
    "Play no-limit Texas Hold'em against four computer players, each with a style of their own.",
    'Before you call, the table shows the pot odds: how often you need to win for the call to pay.',
    'Chips are only for play: no money, nothing to buy, nothing to win.',
  ],
  learns: [
    "Pot odds: when a call pays, and when it doesn't",
    'Reading what a bet says about a hand',
    'Deciding with half the information',
  ],
  releasedOn: '2026-12-24',
  art,
  storageVersion: 1,
};

export default manifest;
