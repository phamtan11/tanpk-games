/** Six events about the neighbours. */
import type { CouncilEvent } from './types.ts';

export const DIPLOMACY: readonly CouncilEvent[] = [
  {
    id: 'envoy',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'An envoy from Dunmarch',
    text: "An envoy from Dunmarch asks to reopen trade. In return, the chief promises to keep his riders off Halvorne's farms.",
    from: 1,
    when: { tradeClosed: 'dunmarch' },
    fact: {
      chance: 0.5,
      reveal: [
        'Dunmarch kept its word.',
        "The chief's sons didn't answer to him, and the raids went on.",
      ],
    },
    options: [
      {
        id: 'reopen',
        label: 'Reopen trade',
        decree: 'reopen trade with Dunmarch',
        now: { trade: { dunmarch: true }, relations: { dunmarch: 10 } },
        ifTrue: { threats: { raids: -1 }, gold: 100 },
        ifFalse: { threats: { raids: 2 }, relations: { dunmarch: -10 } },
        outcome: [
          'Trade reopened, and the border calmed.',
          'Trade reopened, and the raiders came with the carts.',
        ],
      },
      {
        id: 'first',
        label: 'Reopen it once the raids stop',
        decree: 'reopen trade with Dunmarch once the raids have stopped',
        now: { relations: { dunmarch: 3 } },
        ifTrue: { relations: { dunmarch: 5 }, threats: { raids: -1 } },
        outcome: [
          'The raids stopped, and trade can follow.',
          'The raids went on, and nothing was given away.',
        ],
      },
      {
        id: 'home',
        label: 'Send the envoy home',
        decree: 'send the envoy from Dunmarch home',
        now: { relations: { dunmarch: -8 } },
        ifTrue: { threats: { raids: 1 } },
        outcome: [
          'Dunmarch took it as an insult.',
          'Dunmarch sulked, and the raids went on as before.',
        ],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['reopen', 'reopen'],
        says: 'Dunmarch has given its word. Reopen trade, and the border will calm.',
      },
      {
        who: 'brenna',
        backs: ['home', 'home'],
        says: "You don't trade with people who burn your farms.",
      },
      {
        who: 'wren',
        backs: ['reopen', 'first'],
        says: [
          'The chief needs our grain more than he needs his raiders.',
          "The chief's sons don't answer to him. His word won't hold them.",
        ],
      },
    ],
    principle: 'base-rates',
    lesson: 'Ilse trusts promises. Ask how often this neighbour has kept one.',
  },
  {
    id: 'alliance',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: "Sael's alliance",
    text: "Sael asks Halvorne to join a pact against Kerrowan. Sael's council says Kerrowan's bankers are buying swords.",
    from: 2,
    when: { relationAtLeast: ['sael', 60] },
    fact: {
      chance: 0.4,
      reveal: ['Kerrowan was planning war.', 'Kerrowan wanted trade, not war.'],
    },
    options: [
      {
        id: 'join',
        label: 'Join the alliance',
        decree: "join Sael's alliance",
        now: { relations: { sael: 10, kerrowan: -12 }, set: ['alliance'] },
        ifTrue: { threats: { border: -2 }, stability: 4 },
        ifFalse: { threats: { border: 1 } },
        outcome: [
          "Kerrowan's army stayed home, facing two kingdoms.",
          'Kerrowan, which wanted only trade, now counted Halvorne an enemy.',
        ],
      },
      {
        id: 'friendship',
        label: 'Promise friendship, but sign nothing',
        decree: 'promise Sael friendship, and sign nothing',
        now: { relations: { sael: 2 } },
        ifTrue: { threats: { border: 1 } },
        outcome: [
          'Kerrowan saw Sael alone, and gathered its army.',
          'Both neighbours stayed friends.',
        ],
      },
      {
        id: 'refuse',
        label: 'Refuse',
        decree: "refuse Sael's alliance",
        now: { relations: { sael: -8 } },
        ifTrue: { threats: { border: 2 } },
        ifFalse: { relations: { kerrowan: 4 } },
        outcome: ['Kerrowan marched to the border.', 'Kerrowan was pleased, and Sael was not.'],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['join', 'friendship'],
        says: [
          "Kerrowan's bankers are buying swords. Sael sees it, and so should we.",
          "Kerrowan wants trade, not war. Don't make an enemy of it for Sael's sake.",
        ],
      },
      {
        who: 'brenna',
        backs: ['join', 'join'],
        says: "An alliance means Sael's ships beside our spears.",
      },
      {
        who: 'odran',
        backs: ['friendship', 'friendship'],
        says: "Kerrowan is our best customer. Don't anger it.",
      },
    ],
    principle: 'dissent',
    lesson:
      'The Envoy is usually right about what a neighbour will do, even when the room disagrees.',
  },
  {
    id: 'match',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'A match from Kerrowan',
    text: "Kerrowan's king proposes a marriage between his youngest son and the ruler's cousin. The wedding would be in Crown Vale.",
    from: 4,
    because: { flag: 'loan', text: "Kerrowan's bankers already hold Halvorne's loan." },
    fact: {
      chance: 0.35,
      reveal: [
        "Kerrowan's prince had his eye on Halvorne's throne.",
        "Kerrowan's king only wanted his son settled.",
      ],
    },
    options: [
      {
        id: 'accept',
        label: 'Accept the match',
        decree: "accept Kerrowan's match",
        now: { relations: { kerrowan: 15 }, happiness: 3, set: ['match'] },
        ifTrue: { stability: -10 },
        ifFalse: { stability: 3, gold: 200 },
        outcome: [
          'The prince gathered a faction at court.',
          'A happy wedding, and a generous dowry.',
        ],
      },
      {
        id: 'delay',
        label: 'Delay, with gifts',
        decree: "delay Kerrowan's proposal, and send gifts",
        now: { gold: -150, relations: { kerrowan: 3 } },
        ifTrue: { relations: { kerrowan: -3 } },
        outcome: ['Kerrowan saw through the gifts.', 'Kerrowan waited, politely.'],
      },
      {
        id: 'refuse',
        label: 'Refuse the match',
        decree: "refuse Kerrowan's match",
        now: { relations: { kerrowan: -10 } },
        ifTrue: { stability: 2 },
        ifFalse: { threats: { border: 1 } },
        outcome: ['The court was spared a rival.', 'Kerrowan took offence at an honest offer.'],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['refuse', 'accept'],
        says: [
          "Kerrowan's prince has three older brothers and no lands. He wants ours.",
          "Kerrowan has married into Sael's house before, and kept the peace for forty years.",
        ],
      },
      {
        who: 'ancel',
        backs: ['accept', 'accept'],
        says: 'A royal wedding in our temple! The whole kingdom would rejoice.',
      },
      {
        who: 'wren',
        backs: ['refuse', 'accept'],
        says: [
          "The prince's tutors are teaching him Halvorne's laws.",
          "Kerrowan's king just wants his son settled far from court.",
        ],
      },
    ],
    principle: 'second-order',
    lesson: 'Most royal matches keep the peace. Ask what this one would lead to.',
  },
  {
    id: 'islands',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'The river islands',
    text: 'Kerrowan claims the islands in the border river, and their fisheries. Halvorne has fished them for a hundred years.',
    from: 2,
    fact: {
      chance: 0.5,
      reveal: [
        'The old treaty gave the islands to Halvorne.',
        'The old treaty was vague, and Kerrowan had a case.',
      ],
    },
    options: [
      {
        id: 'treaty',
        label: 'Send Ilse with the old treaty',
        decree: 'send the Envoy to Kerrowan with the old treaty',
        now: { relations: { kerrowan: -2 } },
        ifTrue: { relations: { kerrowan: 6 }, gold: 100 },
        ifFalse: { relations: { kerrowan: -8 }, stability: -3 },
        outcome: [
          'The treaty settled it, and Kerrowan withdrew its claim.',
          "Kerrowan's lawyers read the treaty their way, in public.",
        ],
      },
      {
        id: 'share',
        label: 'Share the islands',
        decree: 'share the river islands with Kerrowan',
        now: { relations: { kerrowan: 6 }, gold: -50 },
        ifTrue: { happiness: -3 },
        outcome: [
          'Halvorne gave away half of what was its own.',
          'A fair settlement, and a grateful neighbour.',
        ],
      },
      {
        id: 'garrison',
        label: 'Garrison the islands',
        decree: 'put a garrison on the river islands',
        now: { gold: -150, military: -2 },
        ifTrue: { relations: { kerrowan: -6 } },
        ifFalse: { relations: { kerrowan: -12 }, threats: { border: 1 } },
        outcome: [
          'The soldiers held what the treaty already gave.',
          'Kerrowan answered soldiers with soldiers.',
        ],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['treaty', 'share'],
        says: [
          'The treaty of the two rivers is clear. The islands are ours.',
          "The old treaty is vague. Offer to share before we're shamed.",
        ],
      },
      {
        who: 'brenna',
        backs: ['garrison', 'garrison'],
        says: 'Put soldiers on the islands. Possession settles claims.',
      },
      {
        who: 'tomas',
        backs: ['share', 'share'],
        says: "Share them. Fishermen don't care whose flag flies.",
      },
    ],
    principle: 'dissent',
    lesson: 'When the Envoy speaks of treaties, she knows what she is talking about.',
  },
  {
    id: 'patrol-fee',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: "Sael's patrol fee",
    text: 'Sael asks Halvorne to pay a share of its patrols on the Narrow Sea: 200 crowns.',
    from: 3,
    when: { tradeOpen: 'sael' },
    because: { flag: 'alliance', text: "Because you joined Sael's alliance." },
    fact: {
      chance: 0.5,
      reveal: [
        'Sael would have patrolled anyway, to protect its own cargo.',
        "Sael's council had voted to bring its ships home.",
      ],
    },
    options: [
      {
        id: 'pay',
        label: 'Pay the fee',
        decree: "pay Sael's patrol fee",
        now: { gold: -200, relations: { sael: 6 } },
        ifFalse: { threats: { pirates: -1 } },
        outcome: [
          'Sael thanked Halvorne for paying for what it would have done anyway.',
          "Sael's ships stayed, and the pirates kept away.",
        ],
      },
      {
        id: 'half',
        label: 'Pay half, and send a ship',
        decree: "pay half of Sael's fee, and send a ship to sail with its patrol",
        now: { gold: -100, military: -2, relations: { sael: 3 } },
        ifFalse: { threats: { pirates: -1 } },
        outcome: [
          'Halvorne paid for half of something it got for free.',
          "Halvorne's ship and Sael's kept the sea clear together.",
        ],
      },
      {
        id: 'refuse',
        label: 'Refuse to pay',
        decree: "refuse Sael's patrol fee",
        now: { relations: { sael: -6 } },
        ifFalse: { threats: { pirates: 2 }, gold: -100 },
        outcome: [
          'Sael grumbled, and patrolled anyway.',
          'Sael brought its ships home, and the pirates came back.',
        ],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['pay', 'pay'],
        says: 'Sael is our oldest friend. Pay it, and keep the friendship.',
      },
      {
        who: 'odran',
        backs: ['refuse', 'refuse'],
        says: 'Sael patrols its own trade. Let it pay for its own ships.',
      },
      {
        who: 'wren',
        backs: ['refuse', 'half'],
        says: [
          "Sael's admiral patrols those waters to protect his own cargo.",
          "Sael's council voted to bring its ships home if we don't pay.",
        ],
      },
    ],
    principle: 'opportunity-cost',
    lesson: 'Before paying for something, ask whether you would get it anyway.',
  },
  {
    id: 'hostage',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'A son of Dunmarch',
    text: "Dunmarch's chief offers one of his sons to live at Crown Vale, as a pledge of peace.",
    from: 5,
    when: { relationBelow: ['dunmarch', 50] },
    fact: {
      chance: 0.5,
      reveal: [
        "The boy was the chief's eldest, and his heir.",
        'The boy was a younger son, one of many.',
      ],
    },
    options: [
      {
        id: 'guest',
        label: 'Welcome him as a guest',
        decree: "welcome the chief's son to court as a guest",
        now: { relations: { dunmarch: 12 }, gold: -60, set: ['hostage'] },
        ifTrue: { threats: { raids: -2 } },
        ifFalse: { relations: { dunmarch: -4 }, threats: { raids: 1 } },
        outcome: [
          'The chief kept the peace for his heir.',
          'The chief had other sons, and the raids went on.',
        ],
      },
      {
        id: 'guard',
        label: 'Keep him under guard',
        decree: "keep the chief's son under guard",
        now: { relations: { dunmarch: 4 }, set: ['hostage'] },
        ifTrue: { threats: { raids: -1 } },
        outcome: [
          'The heir was kept safe, if not happy.',
          'A guarded boy, and a chief who hardly noticed.',
        ],
      },
      {
        id: 'refuse',
        label: 'Refuse the pledge',
        decree: "refuse the chief's pledge",
        now: { relations: { dunmarch: -6 } },
        ifTrue: { threats: { raids: 1 } },
        outcome: [
          'The chief took his heir home, and took the refusal badly.',
          'The chief shrugged.',
        ],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['guest', 'guest'],
        says: 'Welcome him as a guest. Trust is built by trusting.',
      },
      {
        who: 'brenna',
        backs: ['guard', 'guard'],
        says: 'Keep him under guard. A hostage is a hostage.',
      },
      {
        who: 'wren',
        backs: ['guest', 'guard'],
        says: [
          "The boy is the chief's eldest. The chief will keep the peace for his son.",
          'The boy is a younger son. The chief has others.',
        ],
      },
    ],
    principle: 'gain',
    lesson: 'Two advisors, two agendas. The one who knew who the boy was decided it.',
  },
];
