/**
 * The Friday demo and the slow effects of earlier choices. Every rule whose condition holds
 * at the end of a week applies once that Friday, and the retro shows its text. Conditions
 * are checked against the week as it ended, before any rule applies.
 */
import { all, atLeast, below, flag, fx, not, trait, type FridayRule } from './types.ts';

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
