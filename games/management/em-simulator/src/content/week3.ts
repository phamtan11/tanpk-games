/**
 * Week 3: overlapping issues and a client escalation. Most scenes here are payoffs: they
 * appear, or change, because of what happened in weeks 1 and 2. Drafts until reviewed (open
 * question 8 in docs/README.md).
 */
import { all, any, below, chance, flag, fx, not, trait, type Choice, type Scene } from './types.ts';

const huyStuck: Scene = {
  id: '3.1',
  slot: '3.1',
  title: 'Huy has been stuck for four days',
  weeks: [3, 3],
  when: all(flag('huy_vague'), not(any(flag('huy_clear'), flag('huy_mentored')))),
  tags: ['coaching', 'delegation'],
  cast: ['huy', 'trang'],
  time: 'Monday, 9:50',
  place: 'Stand-up',
  setup:
    'At stand-up, Huy says "still working on the export" for the fourth day. Afterwards, Trang tells you he has been stuck since Thursday.',
  choices: [
    {
      id: 'sit-with',
      label: 'Sit with him and ask him to walk you through where he is',
      cost: 1,
      style: 'coach',
      acts: ['one-to-one'],
      effects: fx('T+ D+', 'huy_coached'),
      outcome:
        "The format is wrong because the criteria were never clear. He's relieved that someone asked.",
      note: 'Silence from a junior engineer usually means fear, not progress.',
      principle: 'situational',
    },
    {
      id: 'reassign',
      label: 'Reassign the export to Minh',
      cost: 0,
      style: 'director',
      effects: fx('D+ M-', 'huy_shaken'),
      outcome: 'It ships. Huy stops asking for work.',
      note: 'Taking the work away solves the export, and tells Huy what you think of him.',
      principle: 'situational',
    },
    {
      id: 'tell-team',
      label: 'Tell the team that asking for help is expected',
      cost: 0,
      style: 'coach',
      effects: fx('M+'),
      outcome: "It's a good message. It doesn't help Huy today.",
      note: "A message to the whole team is right, and it isn't a substitute for talking to the person.",
      principle: 'situational',
    },
    {
      id: 'ask-linh',
      label: 'Ask Linh to unblock him today',
      cost: 0,
      style: 'director',
      effects: fx('D+', 'linh_load_up'),
      outcome: "She does, in an hour. She's tired.",
      note: 'Vague delegation in week 2 shows up as silence in week 3, and someone else pays for it.',
      principle: 'delegation',
    },
  ],
  note: 'Silence from a junior engineer usually means fear, not progress. Vague delegation in week 2 shows up as silence in week 3.',
  status: 'draft',
};

const huyDemos: Scene = {
  id: '3.1-demo',
  slot: '3.1',
  title: 'Huy demos the export',
  weeks: [3, 3],
  when: any(flag('huy_clear'), flag('huy_mentored')),
  tags: ['feedback', 'delegation'],
  cast: ['huy'],
  time: 'Monday, 9:50',
  place: 'Stand-up',
  setup:
    "Huy demos the CSV export at stand-up, a day early. The format is exactly what the client's dispatchers asked for.",
  choices: [
    {
      id: 'praise',
      label: 'Thank him at stand-up, saying exactly what was good',
      cost: 0,
      style: 'coach',
      effects: fx('M+ T+'),
      outcome: 'He goes red, and picks up the next ticket before the meeting ends.',
      note: 'Clear delegation in week 2 shows up as early delivery in week 3. Say so, specifically.',
      principle: 'sbi',
    },
    {
      id: 'next-feature',
      label: 'Give him a bigger feature straight away',
      cost: 0,
      style: 'director',
      effects: fx('D+'),
      outcome: 'He takes it on, and asks for a check-in before you can offer one.',
      note: 'Momentum is a good time to stretch someone, if the next task is as clear as the last.',
      principle: 'situational',
    },
    {
      id: 'show-sarah',
      label: 'Ask him to show it to Sarah on Wednesday',
      cost: 1,
      style: 'shield',
      acts: ['stakeholder'],
      effects: fx('S+ M+'),
      outcome: "Sarah's dispatchers love it, and Huy hears it from them directly.",
      note: "Letting people present their own work builds their confidence and the client's at once.",
      principle: 'candor',
    },
  ],
  note: 'Clear delegation in week 2 shows up as early delivery in week 3.',
  status: 'draft',
};

const blamelessReview: readonly Choice[] = [
  {
    id: 'own-it',
    label: 'Open the review by owning your part in the miss',
    cost: 0,
    style: 'coach',
    effects: fx('T+ M+'),
    outcome:
      "You say you parked Trang's risk in week 1. The room relaxes, and the review gets honest.",
    variants: [
      {
        when: not(flag('sync_risk_parked')),
        outcome:
          "You say nobody, you included, asked what Trang's tests showed. The room relaxes, and the review gets honest.",
      },
    ],
    note: 'When the manager names their own part first, everyone else can be honest too.',
    principle: 'incident',
  },
  {
    id: 'credit-trang',
    label: 'Credit Trang in the review for finding it first',
    cost: 0,
    style: 'coach',
    effects: fx('T+', 'trang_voice'),
    outcome: 'Trang is quiet, and pleased. Next time she may say it in the room.',
    note: 'A blameless review is the place to show that raising a risk pays off.',
    principle: 'candor',
  },
  {
    id: 'backlog',
    label: 'Skip the review and get back to the backlog',
    cost: 0,
    style: 'driver',
    effects: fx('D+'),
    outcome: "You gain a day. The lesson stays in a few people's heads.",
    note: 'Skipping the review saves a day and spends the lesson.',
    principle: 'incident',
  },
];

const syncLosesDeliveries: Scene = {
  id: '3.2',
  slot: '3.2',
  title: 'Sync loses deliveries',
  weeks: [3, 3],
  when: not(flag('sync_risk_fixed')),
  tags: ['stakeholder', 'conflict'],
  cast: ['sarah', 'linh', 'trang'],
  time: 'Tuesday, 7:30',
  place: 'Phone call',
  setup:
    "In the client's pilot, drivers on bad networks lost the records of 40 deliveries overnight. Sarah calls you before the office opens. It's the offline sync bug: Trang had seen it in her tests weeks ago.",
  choices: [
    {
      id: 'incident-lead',
      label:
        'Make Linh the incident lead. You handle Sarah and Nam, with an update every two hours.',
      cost: 2,
      style: 'shield',
      acts: ['stakeholder'],
      effects: fx('S+ T+', 'incident_handled'),
      outcome: 'The fix ships on Wednesday. Sarah gets each update before she asks for it.',
      note: 'In an incident, separate fixing from communicating, and give each one an owner.',
      principle: 'incident',
    },
    {
      id: 'lead-it',
      label: 'Lead the fix yourself',
      cost: 2,
      style: 'director',
      effects: fx('T-', 'you_bottleneck'),
      outcome: "You're good at it, and the fix ships on Wednesday. Nobody else learned anything.",
      note: 'Leading the fix yourself leaves nobody talking to Sarah, and nobody else learning.',
      principle: 'incident',
    },
    {
      id: 'promise',
      label: 'Promise Sarah a fix by tonight',
      cost: 0,
      style: 'driver',
      effects: fx('S-', 'promise_broken'),
      outcome: "She's calmer for a day. The fix takes until Wednesday.",
      note: 'A promise made to end a hard call becomes the next hard call.',
      principle: 'incident',
    },
    {
      id: 'everyone',
      label: 'Pull the whole team onto it',
      cost: 0,
      style: 'driver',
      effects: fx('D-- M-'),
      outcome: "It's fixed by noon, and everything else stops for the day.",
      note: 'Everyone on one fix is fast, and it leaves nobody on the rest of the launch.',
      principle: 'incident',
    },
  ],
  then: {
    setup: 'The fix is out. Before the blameless review, you decide what to bring to it.',
    choices: blamelessReview,
  },
  note: 'In an incident, separate fixing from communicating, and give each one an owner.',
  status: 'draft',
};

const nearMiss: Scene = {
  id: '3.2-near-miss',
  slot: '3.2',
  title: 'A near miss',
  weeks: [3, 3],
  when: flag('sync_risk_fixed'),
  tags: ['feedback'],
  cast: ['trang'],
  time: 'Tuesday, 7:30',
  place: 'Team chat',
  setup:
    "Overnight, Trang's test caught a sync bug in the pilot build before it reached any driver. The fix the team planned in week 1 did its job.",
  choices: [
    {
      id: 'public',
      label: 'Credit her in front of the team',
      cost: 0,
      style: 'coach',
      effects: fx('T+ M+', 'trang_voice'),
      outcome: "The team claps. Trang turns pink, and says it was everyone's fix.",
      note: "Praise a risk raised early in public, so the team learns it's worth doing.",
      principle: 'candor',
    },
    {
      id: 'private',
      label: 'Thank her privately',
      cost: 0,
      style: 'coach',
      effects: fx('T+'),
      outcome: 'She thanks you back. The rest of the team never hears about it.',
      note: 'Private thanks reach the person. Public thanks also teach the team.',
      principle: 'candor',
    },
    {
      id: 'move-on',
      label: 'Note it in the release log and move on',
      cost: 0,
      style: 'driver',
      effects: fx('D+'),
      outcome: 'The pilot continues on schedule.',
      note: 'A near miss is free evidence that your process works. Take the lesson while it costs nothing.',
      principle: 'incident',
    },
  ],
  note: "Praise a risk raised early in public, so the team learns it's worth doing.",
  status: 'draft',
};

/** Sarah has heard a date from you before, or has already gone over your head once. */
const sarahHurt = any(flag('promise_broken'), flag('date_promised'), flag('sarah_escalated'));

/** Checked on Monday of week 3: the launch looks at risk, or Sarah has escalated before. */
const sarahWorried = any(below('delivery', 55), flag('sarah_escalated'));

const sarahGoesToNam: Scene = {
  id: '3.3',
  slot: '3.3',
  title: 'Sarah goes to Nam',
  weeks: [3, 3],
  when: sarahWorried,
  tags: ['stakeholder'],
  cast: ['sarah', 'nam'],
  time: 'Wednesday, 13:00',
  place: 'Email',
  setup:
    'Sarah emails Nam directly: she is "losing confidence in the date" and wants a plan she can trust. Nam forwards it to you with one line: "Call me."',
  choices: [
    {
      id: 'recovery-plan',
      label: 'Set up a joint call, and bring a recovery plan with two scope options',
      cost: 2,
      style: 'shield',
      acts: ['stakeholder'],
      effects: fx('S++ D+', 'recovery_plan'),
      outcome: "It's hard work. Sarah picks an option, and the call ends on a plan.",
      variants: [
        {
          when: all(flag('sarah_trusts_range'), not(flag('promise_broken'))),
          effects: fx('S+++ D+', 'recovery_plan'),
          outcome:
            'Sarah has had straight forecasts from you since week 1. She picks an option in ten minutes.',
        },
        {
          when: sarahHurt,
          effects: fx('S+ D+', 'recovery_plan'),
          outcome:
            "It's hard work, and Sarah is wary: she has heard plans from you before. She picks an option anyway.",
        },
      ],
      note: 'Escalations are usually about uncertainty more than the slip. Bring options, not explanations.',
      principle: 'hom',
    },
    {
      id: 'scope-changed',
      label: 'Tell Nam that the scope kept changing',
      cost: 0,
      style: 'shield',
      effects: fx('S-'),
      outcome: "It's true, and it sounds defensive.",
      note: "Being right about the cause doesn't give anyone back their confidence.",
      principle: 'hom',
    },
    {
      id: 'promise-date',
      label: 'Take the blame and promise the date',
      cost: 0,
      style: 'driver',
      effects: fx('S+ D-', 'date_promised'),
      outcome: 'It buys calm, and the team pays for it.',
      variants: [
        {
          when: flag('date_promised'),
          effects: fx('S- D-', 'date_promised'),
          outcome: "You promised this date once already. Nam asks what's different this time.",
        },
      ],
      note: "A promise buys calm today with the team's next three weeks.",
      principle: 'hom',
    },
    {
      id: 'call-sarah',
      label: 'Call Nam back briefly, then ask Sarah what changed for her',
      cost: 1,
      style: 'coach',
      acts: ['stakeholder'],
      effects: fx('S+', 'sarah_ally'),
      outcome: 'Her own director is pressuring her. You are both solving the same problem.',
      variants: [
        {
          when: sarahHurt,
          effects: fx('', 'sarah_ally'),
          outcome:
            'She is guarded, and tells you about her director only at the end. It is a start.',
        },
      ],
      note: 'Asking what changed often shows you the pressure behind the email.',
      principle: 'grow',
    },
  ],
  note: 'Escalations are usually about uncertainty more than the slip. Bring options, not explanations.',
  status: 'draft',
};

const sarahChecksIn: Scene = {
  id: '3.3-check-in',
  slot: '3.3',
  title: 'Sarah checks in',
  weeks: [3, 3],
  when: not(sarahWorried),
  tags: ['stakeholder'],
  cast: ['sarah'],
  time: 'Wednesday, 13:00',
  place: 'Video call',
  setup:
    'Sarah asks for a short call. Her director wants to hear that the launch is on track, and she wants to say so with confidence.',
  choices: [
    {
      id: 'walk-through',
      label: 'Walk her through the progress, the risks left, and your confidence',
      cost: 1,
      style: 'shield',
      acts: ['stakeholder'],
      effects: fx('S++'),
      outcome: "She takes notes. She can answer her director's questions without calling you.",
      note: 'Confidence comes from seeing the risks as well as the progress.',
      principle: 'hom',
    },
    {
      id: 'summary',
      label: 'Send a short written summary instead of a call',
      cost: 0,
      style: 'director',
      effects: fx('S+'),
      outcome:
        'It is clear, and she forwards it upward. Two follow-up questions arrive that evening.',
      note: 'A summary scales, but a worried stakeholder often needs the conversation.',
      principle: 'hom',
    },
    {
      id: 'date-is-safe',
      label: 'Tell her the date is safe',
      cost: 0,
      style: 'driver',
      effects: fx('S+', 'date_promised'),
      outcome: 'She relaxes. The date is now your promise.',
      note: '"It\'s safe" is a promise. Show her the evidence, and let her decide.',
      principle: 'hom',
    },
  ],
  note: 'When things go well, a stakeholder still needs evidence, not reassurance.',
  status: 'draft',
};

/** Whether Linh stays after you ask what would make staying right for her. */
const linhListenedTo = any(flag('linh_heard'), flag('linh_promised'));
const linhWillStay = any(all(linhListenedTo, chance(0.8)), all(not(linhListenedTo), chance(0.5)));

const linhHasAnOffer: Scene = {
  id: '3.4',
  slot: '3.4',
  title: 'Linh has an offer',
  weeks: [3, 3],
  when: flag('linh_flight_risk'),
  tags: ['wellbeing'],
  cast: ['linh', 'nam'],
  time: 'Wednesday, 18:10',
  place: 'Team area, after hours',
  setup: 'Linh tells you she has an offer from another company. She has to answer by Friday.',
  choices: [
    {
      id: 'ask-why',
      label: 'Ask what would make staying the right choice for her',
      cost: 1,
      style: 'coach',
      acts: ['one-to-one'],
      effects: fx('T+ D--', 'linh_leaves'),
      outcome:
        "It's scope and recognition, not money. You offer what you can. On Friday, she tells you she's going.",
      variants: [
        {
          when: all(trait('linh:overloaded'), linhWillStay),
          effects: fx('T++', 'linh_stays'),
          outcome:
            "It's the load: she can't keep doing two people's work. You move half of it, and on Friday she tells you she'll stay.",
        },
        {
          when: all(trait('linh:disengaged'), linhWillStay),
          effects: fx('T++', 'linh_stays'),
          outcome:
            "It's scope and recognition, not money. You offer what you can, and on Friday she tells you she'll stay.",
        },
        {
          when: trait('linh:overloaded'),
          outcome:
            "It's the load: she can't keep doing two people's work, and you can't move enough of it before launch. On Friday, she tells you she's going.",
        },
      ],
      note: 'By the time an offer arrives, the conversation that mattered happened weeks ago. Listen for the reason now.',
      principle: 'one-to-ones',
    },
    {
      id: 'counter-offer',
      label: 'Talk to Nam about a counter-offer',
      cost: 1,
      style: 'shield',
      acts: ['stakeholder'],
      effects: fx('S- D--', 'linh_leaves'),
      outcome: 'Nam agrees reluctantly. On Friday, Linh tells you it was never about the money.',
      variants: [
        {
          when: chance(0.4),
          effects: fx('S- T+', 'linh_stays'),
          outcome: 'Nam agrees reluctantly. The money helps, and on Friday she says she will stay.',
        },
      ],
      note: 'Money answers a question about money. Find out first what her question is.',
      principle: 'one-to-ones',
    },
    {
      id: 'handover',
      label: 'Wish her well, and plan a handover',
      cost: 0,
      style: 'director',
      effects: fx('D--', 'linh_leaves'),
      outcome: "It's respectful, and the launch just got harder.",
      note: 'Letting someone go gracefully keeps the door open. It still costs the team.',
      principle: 'one-to-ones',
    },
    {
      id: 'until-launch',
      label: 'Ask her to stay until launch',
      cost: 0,
      style: 'driver',
      effects: fx('T-', 'linh_leaves_after'),
      outcome: 'She agrees, and starts counting the days.',
      note: 'Asking for more time saves the launch and spends what goodwill is left.',
      principle: 'one-to-ones',
    },
  ],
  note: 'By the time an offer arrives, the conversation that mattered happened weeks ago. Listen for the reason now.',
  status: 'draft',
};

const saturday: Scene = {
  id: '3.5',
  slot: '3.5',
  title: 'A Saturday to catch up',
  weeks: [3, 3],
  tags: ['wellbeing', 'prioritisation'],
  cast: ['trang'],
  time: 'Thursday, 17:00',
  place: 'Team area',
  setup:
    'At planning, someone suggests that the team works on Saturday to get ahead of the launch. A few people nod. Trang says nothing.',
  choices: [
    {
      id: 'volunteers',
      label: "Volunteers only, and you'll be there too",
      cost: 1,
      style: 'driver',
      effects: fx('D+ M-'),
      outcome: 'Three people come. Trang feels she should have.',
      variants: [
        {
          when: flag('trang_voice'),
          outcome:
            "Trang says she won't come, and that the real fix is a smaller scope. Three people come anyway.",
        },
      ],
      note: '"Volunteers only" rarely feels optional to the quiet people in the room.',
      principle: 'pace',
    },
    {
      id: 'cut-scope',
      label: 'No. Cut scope with Sarah instead.',
      cost: 1,
      style: 'shield',
      acts: ['stakeholder'],
      effects: fx('D+ M++ S-', 'scope_cut'),
      outcome: "It's a harder call with Sarah. The team comes back rested on Monday.",
      note: "Overtime borrows from next week's team. Make the trade on purpose, and only once.",
      principle: 'pace',
    },
    {
      id: 'alone',
      label: 'Work on Saturday yourself, alone',
      cost: 2,
      style: 'shield',
      effects: fx('D+', 'you_bottleneck'),
      outcome: 'The team has a quiet weekend. You start next week already tired.',
      note: 'Covering for the team yourself hides the problem instead of fixing it.',
      principle: 'pace',
    },
    {
      id: 'everyone',
      label: "Everyone comes in. It's one Saturday.",
      cost: 0,
      style: 'driver',
      effects: fx('D++ M--', 'crunch_normalised'),
      outcome: 'It works this time. Next time, it will be the plan.',
      variants: [
        {
          when: flag('trang_voice'),
          outcome:
            'Trang says, in front of everyone, that a smaller scope would be better. You go ahead. It works this time.',
        },
      ],
      note: "Overtime borrows from next week's team. Make the trade on purpose, and only once.",
      principle: 'pace',
    },
  ],
  note: "Overtime borrows from next week's team. Make the trade on purpose, and only once.",
  status: 'draft',
};

const recognition: Scene = {
  id: '3.6',
  slot: '3.6',
  title: 'Recognition',
  weeks: [3, 3],
  tags: ['feedback'],
  cast: ['trang'],
  time: 'Friday, 15:30',
  place: 'Before the retro',
  setup:
    'Trang spent her evenings building a test harness for bad networks. Nobody asked her to, and nobody has mentioned it.',
  choices: [
    {
      id: 'retro-thanks',
      label: 'Thank her in the retro: what she built, and what it prevented',
      cost: 0,
      style: 'coach',
      effects: fx('T+ M+', 'trang_voice'),
      outcome: "She's embarrassed, and pleased.",
      note: 'Specific praise teaches the team what good looks like. Vague praise only says that you were there.',
      principle: 'sbi',
    },
    {
      id: 'tell-nam',
      label: 'Mention it in your update to Nam',
      cost: 0,
      style: 'shield',
      effects: fx('S+'),
      outcome: 'Nam notices her. She never hears about it.',
      note: 'Praise passed upward helps a career, but the person should hear it from you first.',
      principle: 'candor',
    },
    {
      id: 'ask-her',
      label: "Ask her privately how she'd like it recognised",
      cost: 1,
      style: 'coach',
      acts: ['one-to-one'],
      effects: fx('T++', 'trang_presents'),
      outcome: "She'd like to present it to the client's QA team. You set it up for next week.",
      note: 'Asking how someone wants to be recognised makes the recognition fit them.',
      principle: 'candor',
    },
    {
      id: 'no-evenings',
      label: 'Tell her not to work evenings',
      cost: 0,
      style: 'shield',
      effects: fx('M+'),
      outcome: "It's caring, and it misses the work itself.",
      note: "Looking after someone's time is right, and the work still deserves to be seen.",
      principle: 'pace',
    },
  ],
  note: 'Specific praise teaches the team what good looks like. Vague praise only says that you were there.',
  status: 'draft',
};

export const WEEK_3: readonly Scene[] = [
  huyStuck,
  huyDemos,
  syncLosesDeliveries,
  nearMiss,
  sarahGoesToNam,
  sarahChecksIn,
  linhHasAnOffer,
  saturday,
  recognition,
];
