import type { GameManifest } from '@tanpk-games/platform';
import art from './art.ts';

const manifest: GameManifest = {
  id: 'kingdom-advisor',
  category: 'strategy',
  slug: 'kingdom-advisor',
  title: 'Kingdom Advisor',
  pitch:
    'Your council always has advice. Work out whose interests it serves, then seal the decree.',
  // Played in Vietnamese; the portal's pages about it stay English.
  language: {
    code: 'vi',
    pitch:
      'Hội đồng lúc nào cũng sẵn lời khuyên. Hãy tìm xem nó phục vụ lợi ích của ai, rồi đóng dấu sắc lệnh.',
  },
  status: 'workshop',
  difficulty: { level: 2, label: 'One council, twelve seasons' },
  playtime: { minutes: 12, per: 'session' },
  tech: 'dom',
  howToPlay: [
    'Each season, your council of six debates one or two matters. Every advisor wants something, and knows only part of the truth.',
    "Choose an option and seal the decree, then set the season's taxes, trade and army spending.",
    'When a season ends, the Chronicle shows what happened and whose advice held up. Rule for three years without revolt or ruin.',
  ],
  learns: [
    'Weighing advice by what the adviser wants',
    'Seeing the second-order effects of a decision',
  ],
  releasedOn: '2026-12-24',
  art,
  storageVersion: 1,
};

export default manifest;
