/**
 * How a run ends, checked in order after the last Friday. The thresholds are drafts, tuned with
 * the balance simulator (test/balance.test.ts) and later in playtests.
 */
import { all, any, atLeast, below, flag, not, type Ending } from './types.ts';

const linhResigned = any(flag('linh_leaves'), flag('linh_leaves_after'));

export const ENDINGS: readonly Ending[] = [
  {
    id: 'bottleneck',
    title: 'You became the bottleneck',
    when: all(flag('you_bottleneck', 2), below('delivery', 50)),
    text: 'You worked harder than anyone, and the launch still slipped. Every decision, review and late fix went through you, and the team learned to wait.',
  },
  {
    id: 'trust',
    title: 'The team that trusts you',
    when: all(
      atLeast('delivery', 50),
      atLeast('trust', 70),
      atLeast('morale', 40),
      not(linhResigned),
      not(flag('crunch_normalised')),
    ),
    text: 'Atlas is on track for launch, and the team brings you problems while they are still small. That is the hardest part of the job, and you did it.',
  },
  {
    id: 'cost',
    title: 'Shipped, but at a cost',
    when: atLeast('delivery', 50),
    text: "Atlas is on track for launch, and it cost something to get there: trust in you, the team's energy, or a colleague. Your key moments show where.",
  },
  {
    id: 'late',
    title: 'Late, but the team held together',
    when: all(atLeast('trust', 60), atLeast('morale', 40)),
    text: 'The launch will slip. The team knows why, trusts you to say so, and is still in one piece to finish it.',
  },
  {
    id: 'lost',
    title: 'Lost the room',
    when: all(),
    text: 'The launch will slip, and the team has stopped telling you things. Rebuilding trust starts with a lot of listening.',
  },
];
