/**
 * The Friday demo and the slow effects of earlier choices, good and bad. Every rule whose
 * condition holds at the end of a week applies that Friday, and the retro shows its text: a
 * rule marked `once` only the first time. Conditions are checked against the week as it ended,
 * before any rule applies.
 */
import { all, any, atLeast, below, flag, fx, not, trait, type FridayRule } from './types.ts';

export const FRIDAY_RULES: readonly FridayRule[] = [
  {
    id: 'demo-went-well',
    when: atLeast('delivery', 60),
    effects: fx('S+'),
    text: 'The Friday demo went smoothly, and Sarah said so.',
  },
  {
    id: 'demo-slipped',
    when: below('delivery', 40),
    effects: fx('S-'),
    text: 'A feature slipped from the Friday demo.',
  },
  {
    id: 'red-without-warning',
    when: all(flag('status_light'), below('delivery', 40)),
    effects: fx('S-'),
    text: "Your status for Nam said amber. He heard it was red from the client's side first.",
  },
  {
    id: 'bad-news-early',
    when: all(flag('nam_weekly'), below('delivery', 40)),
    effects: fx('S+'),
    text: "Nam heard about the slip from you first, at Friday's walk-through, and helped with Sarah.",
  },
  {
    id: 'sarah-expected-it',
    when: all(flag('sarah_trusts_range'), below('delivery', 40)),
    effects: fx('S+'),
    text: 'Sarah expected the slip: it was inside the range you gave her in week 1.',
  },
  {
    id: 'promised-date-slipping',
    weeks: [2, 3],
    once: true,
    when: all(flag('date_promised'), below('delivery', 45)),
    effects: fx('S--'),
    text: 'The date you promised Sarah is slipping, and she can see it.',
  },
  {
    id: 'sarah-defends-the-plan',
    once: true,
    when: flag('sarah_ally'),
    effects: fx('S+'),
    text: 'Sarah defended your plan to her own director.',
  },
  {
    id: 'work-waits-for-you',
    when: flag('you_bottleneck', 2),
    effects: fx('D-- T-'),
    text: 'Decisions and reviews are queuing up behind you. The team waits.',
  },
  {
    id: 'linh-running-on-empty',
    when: all(trait('linh:overloaded'), flag('linh_load_up', 2), not(flag('linh_flight_risk'))),
    effects: fx('M-', 'linh_flight_risk'),
    text: "Linh is running on empty. You notice she's started to take calls outside.",
  },
  {
    id: 'payments-estimate',
    weeks: [2, 2],
    when: all(trait('minh:eager'), flag('minh_owns_payments'), not(flag('payments_reviewed'))),
    effects: fx('D-'),
    text: 'The payments work needs another week: the estimate was half of what it should have been.',
  },
  {
    id: 'thread-still-open',
    when: flag('conflict_festering'),
    effects: fx('M-'),
    text: 'The code review thread is still open, and people have taken sides.',
  },
  {
    id: 'scope-creep',
    when: flag('scope_added'),
    effects: fx('D-'),
    text: 'The new notifications are eating the sprint.',
  },
  {
    id: 'trang-speaks-up',
    once: true,
    when: flag('trang_voice'),
    effects: fx('D+'),
    text: 'At planning, Trang raised a test risk herself, before anyone asked.',
  },
  {
    id: 'huy-asks-early',
    once: true,
    when: flag('huy_coached'),
    effects: fx('D+'),
    text: 'Huy asked for help on his first morning with a new task, not his fourth.',
  },
  {
    id: 'minh-estimates',
    weeks: [3, 3],
    once: true,
    when: any(flag('minh_coached'), all(flag('minh_feedback'), trait('minh:eager'))),
    effects: fx('D+'),
    text: "Minh's latest estimate included the testing, and it held.",
  },
  {
    id: 'reviews-calm-down',
    once: true,
    when: flag('conflict_resolved'),
    effects: fx('M+'),
    text: "Linh and Minh now review each other's code without the sharp edges.",
  },
  {
    id: 'quiet-afternoons',
    when: flag('focus_protected'),
    effects: fx('D+'),
    text: 'Quiet afternoons are paying off: the burndown is moving again.',
  },
  {
    id: 'huy-stopped-asking',
    when: flag('huy_shaken'),
    effects: fx('D-'),
    text: 'Huy has stopped asking questions, and his work is slower for it.',
  },
];
