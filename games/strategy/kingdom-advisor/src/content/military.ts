/** Six events about the army and the threats it faces. */
import type { CouncilEvent } from './types.ts';

export const MILITARY: readonly CouncilEvent[] = [
  {
    id: 'raiders',
    kind: 'military',
    domain: 'war',
    title: 'Raiders in Northmarch',
    text: 'Riders from over the Dunmarch border have burned three farms in Northmarch. The villages want the crown to act.',
    when: { threatAtLeast: ['raids', 2] },
    fact: {
      chance: 0.4,
      reveal: [
        "The raiders were a war-band sent by Dunmarch's chief.",
        'The raiders were hungry herders, outlaws in their own clans.',
      ],
    },
    options: [
      {
        id: 'army',
        label: 'Send the army north',
        decree: 'send the army north to hunt the raiders',
        now: { gold: -150 },
        ifTrue: { military: -4, threats: { raids: -2 }, relations: { dunmarch: -10 } },
        ifFalse: { military: -1, threats: { raids: -1 } },
        outcome: [
          'The army drove off the war-band, and Dunmarch took it as an insult.',
          'The army chased herders through the hills for a season.',
        ],
      },
      {
        id: 'grain',
        label: 'Send grain and an offer of work',
        decree: 'send grain to the border villages, and offer the raiders work',
        now: { gold: -80, food: -1 },
        ifTrue: { threats: { raids: 1 }, happiness: -3 },
        ifFalse: { threats: { raids: -2 }, relations: { dunmarch: 5 }, happiness: 3 },
        outcome: [
          'The war-band took the grain and kept raiding.',
          'The herders took the work, and the raids stopped.',
        ],
      },
      {
        id: 'protest',
        label: "Protest to Dunmarch's chief",
        decree: "send a protest to Dunmarch's chief",
        ifTrue: { threats: { raids: -1 }, relations: { dunmarch: 2 } },
        ifFalse: { happiness: -3 },
        outcome: [
          'Named in public, the chief called his riders home.',
          "The chief couldn't stop outlaws he didn't command.",
        ],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['army', 'army'],
        says: 'Send the army. Raiders understand steel and nothing else.',
      },
      {
        who: 'ilse',
        backs: ['protest', 'protest'],
        says: 'Write to the chief. He promised peace on the border last year.',
      },
      {
        who: 'wren',
        backs: ['protest', 'grain'],
        says: [
          "These riders wear the chief's colours. He'll call them off if we name him.",
          "They're starving herders, not soldiers. Feed them and they'll go home.",
        ],
      },
    ],
    principle: 'dissent',
    lesson: 'When every problem looks like a war to someone, ask what else it could be.',
  },
  {
    id: 'pirates',
    kind: 'military',
    domain: 'war',
    title: 'Sails off Saltmere',
    text: 'Pirate sails have been seen off Saltmere. Two merchant ships were taken last month.',
    when: { threatAtLeast: ['pirates', 1] },
    fact: {
      chance: 0.55,
      reveal: ['There were only a few pirate ships.', 'There were a dozen pirate ships.'],
    },
    options: [
      {
        id: 'galley',
        label: 'Build a war galley',
        decree: 'build a war galley at Saltmere',
        now: { gold: -350 },
        ifTrue: { threats: { pirates: -1 } },
        ifFalse: { threats: { pirates: -3 }, gold: 200 },
        outcome: [
          'A war galley, for a few small boats.',
          'The galley broke the pirate fleet and saved its cargo.',
        ],
      },
      {
        id: 'patrol',
        label: "Ask Sael's fleet to patrol",
        decree: "ask Sael's fleet to patrol the Narrow Sea",
        now: { relations: { sael: -3 } },
        ifTrue: { threats: { pirates: -2 } },
        ifFalse: { threats: { pirates: -1 }, gold: -100 },
        outcome: [
          "Sael's ships saw the pirates off.",
          "Sael's ships were too few for a dozen pirates.",
        ],
      },
      {
        id: 'arm',
        label: 'Arm the merchant ships',
        decree: 'let the merchant ships arm themselves',
        now: { gold: -100 },
        ifTrue: { threats: { pirates: -1 } },
        ifFalse: { gold: -250, happiness: -2 },
        outcome: ['Armed merchants were enough.', 'The pirates took three more ships.'],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['patrol', 'galley'],
        says: [
          "A handful of pirates. Ask Sael's ships to see them off.",
          'There are a dozen sails out there. We need a war galley of our own.',
        ],
      },
      {
        who: 'ilse',
        backs: ['patrol', 'patrol'],
        says: "Ask Sael. They'll be glad to help a friend.",
      },
      {
        who: 'odran',
        backs: ['arm', 'arm'],
        says: "Let the merchants arm their own ships. It's their cargo.",
      },
    ],
    principle: 'base-rates',
    lesson:
      'The Marshal is usually right about how strong an enemy is, even when she wants a bigger army.',
  },
  {
    id: 'levies',
    kind: 'military',
    domain: 'war',
    title: 'Levies for the north',
    text: 'Brenna asks for new levies in the north: two hundred spears, raised from the villages and paid by the crown.',
    from: 1,
    fact: {
      chance: 0.45,
      reveal: [
        'Dunmarch struck in force that year.',
        'Dunmarch was quarrelling with itself, and no one came.',
      ],
    },
    options: [
      {
        id: 'levies',
        label: 'Raise the levies',
        decree: 'raise two hundred spears in the north',
        now: { gold: -200, happiness: -3 },
        later: { in: 2, effects: { military: 8 } },
        ifTrue: { stability: 4 },
        outcome: [
          'The north held when Dunmarch came.',
          'The spears stood guard over a quiet border.',
        ],
      },
      {
        id: 'archers',
        label: "Hire the Riverholds' archers for a season",
        decree: "hire the Riverholds' archers for a season",
        now: { gold: -120, military: 3 },
        ifTrue: { stability: -3 },
        outcome: ['The archers were too few.', 'The archers had an easy season.'],
      },
      {
        id: 'garrisons',
        label: 'Trust the garrisons',
        decree: 'trust the garrisons as they are',
        ifTrue: { stability: -8, gold: -200 },
        outcome: [
          'Dunmarch broke through, and burned the harvest.',
          'Nothing came, and nothing was spent.',
        ],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['levies', 'levies'],
        says: 'Raise two hundred spears in the north. The raids stop when they see steel.',
      },
      {
        who: 'wren',
        backs: ['levies', 'garrisons'],
        says: [
          "Dunmarch's chief is gathering every rider he has.",
          'Dunmarch is quarrelling with itself. No one is coming.',
        ],
      },
      {
        who: 'odran',
        backs: ['garrisons', 'garrisons'],
        says: 'The garrisons cost us enough already.',
      },
    ],
    principle: 'gain',
    lesson: 'Ask what the Marshal gains from a bigger army before you pay for one.',
  },
  {
    id: 'deserters',
    kind: 'military',
    domain: 'war',
    title: 'Deserters at Crown Vale',
    text: "Twenty soldiers have left the castle garrison. They say their pay hasn't come for two seasons.",
    from: 2,
    fact: {
      chance: 0.5,
      reveal: [
        'Their captain had been stealing the pay.',
        'The pay was late because the treasury was. The men were tired of war.',
      ],
    },
    options: [
      {
        id: 'hang',
        label: 'Pay the rest, and punish the deserters',
        decree: 'pay the garrison, and punish the deserters',
        now: { gold: -150, happiness: -4, military: 2 },
        ifTrue: { military: -3 },
        ifFalse: { military: 2 },
        outcome: [
          'The pay went missing again, and more men left.',
          'The garrison was paid, and stayed.',
        ],
      },
      {
        id: 'audit',
        label: 'Pardon them, and audit the captain',
        decree: "pardon the deserters, and audit the captain's accounts",
        now: { gold: -150 },
        ifTrue: { gold: 200, military: 3 },
        ifFalse: { military: -2, stability: -2 },
        outcome: [
          'The audit found the stolen pay, and the men came back.',
          'The audit found nothing, and the pardon looked weak.',
        ],
      },
      {
        id: 'release',
        label: 'Let them go',
        decree: 'release the deserters from service',
        now: { military: -5 },
        outcome: [
          'The garrison shrank, and the thief kept stealing.',
          'The garrison shrank, and the payroll with it.',
        ],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['hang', 'hang'],
        says: 'Deserters are deserters. Pay the rest, and make an example of them.',
      },
      {
        who: 'odran',
        backs: ['audit', 'release'],
        says: [
          "The captain's accounts don't add up.",
          'Let them go. Fewer mouths, smaller payroll.',
        ],
      },
      {
        who: 'wren',
        backs: ['audit', 'release'],
        says: [
          'The captain has been seen buying land in Saltmere.',
          'The captain is honest. The men are just tired of war.',
        ],
      },
    ],
    principle: 'second-order',
    lesson: 'Look for the cause before choosing the punishment.',
  },
  {
    id: 'fort',
    kind: 'military',
    domain: 'war',
    title: 'Half a fort',
    text: 'The last ruler began a stone fort at Northmarch. 600 crowns have gone into it, and it is half built. Finishing it will cost 500 more.',
    from: 3,
    when: { threatAtLeast: ['raids', 2] },
    fact: {
      chance: 0.5,
      reveal: [
        'The raids went on, year after year.',
        "Dunmarch's chief made peace with his clans, and the raids died away.",
      ],
    },
    options: [
      {
        id: 'finish',
        label: 'Finish the fort',
        decree: 'finish the fort at Northmarch',
        now: { gold: -500, set: ['fort'] },
        later: { in: 2, effects: { military: 8, threats: { raids: -1 } } },
        ifTrue: { stability: 8, threats: { raids: -1 } },
        outcome: ['The fort held the north.', 'A finished fort, guarding a quiet border.'],
      },
      {
        id: 'palisades',
        label: 'Pay the villages to build palisades',
        decree: 'pay the northern villages to build their own palisades',
        now: { gold: -150, happiness: 2 },
        ifTrue: { stability: -2 },
        ifFalse: { threats: { raids: -1 } },
        outcome: [
          'Palisades were not enough against a war-band.',
          'Palisades were enough for the last few raids.',
        ],
      },
      {
        id: 'leave',
        label: 'Leave it half built',
        decree: 'leave the fort half built',
        ifTrue: { stability: -6, gold: -150 },
        outcome: [
          'The raids went on, and the half fort was no use.',
          'The raids ended, and 500 crowns were saved.',
        ],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['finish', 'finish'],
        says: 'Six hundred crowns are in those walls. Finish what we started.',
      },
      {
        who: 'odran',
        backs: ['leave', 'leave'],
        says: 'Not another crown into that pile of stones.',
      },
      {
        who: 'wren',
        backs: ['finish', 'leave'],
        says: [
          "Dunmarch's young men are raised on raiding. This won't end in a year.",
          "Dunmarch's chief wants peace before winter. The raids will stop.",
        ],
      },
    ],
    principle: 'sunk-cost',
    lesson:
      'The 600 crowns were gone either way. The only question was what finishing the fort would buy.',
  },
  {
    id: 'mercenaries',
    kind: 'military',
    domain: 'war',
    title: 'Swords for hire',
    text: 'A company of mercenaries camps outside Crown Vale. Their captain offers their swords for a year, at 350 crowns.',
    from: 4,
    fact: {
      chance: 0.5,
      reveal: [
        'The company was loyal to whoever paid it.',
        'The company had sold out its last employer.',
      ],
    },
    options: [
      {
        id: 'year',
        label: 'Hire them for a year',
        decree: 'hire the mercenary company for a year',
        now: { gold: -350, military: 12 },
        ifTrue: { stability: 10, threats: { border: -1 } },
        ifFalse: { military: -12, gold: -200, stability: -6 },
        outcome: [
          'The company served well all year.',
          'The company left in the night, with the pay chest.',
        ],
      },
      {
        id: 'season',
        label: 'Hire them for one season',
        decree: 'hire the mercenary company for one season, as a trial',
        now: { gold: -120, military: 6 },
        ifTrue: { stability: 3 },
        ifFalse: { military: -6, gold: -100 },
        outcome: [
          'A good season. A year would have been better.',
          'They left after a season, and took less with them.',
        ],
      },
      {
        id: 'away',
        label: 'Send them away',
        decree: 'send the mercenary company away',
        outcome: ['A loyal company went to serve Sael.', 'They went to cheat someone else.'],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['year', 'year'],
        says: 'Twelve hundred blades for a year. Take them.',
      },
      {
        who: 'odran',
        backs: ['away', 'away'],
        says: 'Mercenaries are the dearest soldiers there are.',
      },
      {
        who: 'wren',
        backs: ['year', 'away'],
        says: [
          'Their captain has served Sael for ten years without a broken contract.',
          'This company sold out its last employer to Dunmarch.',
        ],
      },
    ],
    principle: 'undo',
    lesson: "A season's trial can be undone. A year's contract can't.",
  },
];
