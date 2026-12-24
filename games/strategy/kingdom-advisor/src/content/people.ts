/** Four events about the people and their faith. */
import type { CouncilEvent } from './types.ts';

export const PEOPLE: readonly CouncilEvent[] = [
  {
    id: 'fever',
    kind: 'people',
    domain: 'people',
    title: 'Fever in Saltmere',
    text: 'A fever has broken out in the harbour streets of Saltmere. Ships from Sael come in every day.',
    from: 1,
    fact: {
      chance: 0.45,
      reveal: [
        'The fever was spreading.',
        'It was the marsh fever, as every summer, and it passed.',
      ],
    },
    options: [
      {
        id: 'close',
        label: 'Close the port',
        decree: 'close the port of Saltmere until the fever passes',
        now: { gold: -250, relations: { sael: -3 } },
        ifTrue: { happiness: 2, stability: 4 },
        ifFalse: { happiness: -4 },
        outcome: [
          'Closing the port stopped the fever at Saltmere.',
          'The port closed for a fever that would have passed.',
        ],
      },
      {
        id: 'physicians',
        label: 'Send physicians',
        decree: 'send the court physicians to Saltmere',
        now: { gold: -120 },
        ifTrue: { happiness: -3, stability: -4 },
        ifFalse: { happiness: 4 },
        outcome: [
          'The physicians were too few, and the fever spread.',
          'The physicians were thanked in every street.',
        ],
      },
      {
        id: 'pray',
        label: 'Pray at the temple',
        decree: 'hold prayers for Saltmere at the temple',
        now: { gold: -40 },
        ifTrue: { happiness: -8, stability: -8 },
        ifFalse: { happiness: 2 },
        outcome: [
          'The fever reached Crown Vale.',
          'The fever passed, and the prayers were remembered.',
        ],
      },
    ],
    advice: [
      {
        who: 'ancel',
        backs: ['close', 'pray'],
        says: [
          'The sick are coming from every street. Close the port before it reaches Crown Vale.',
          "It's the marsh fever, as every summer. Pray, and it will pass.",
        ],
      },
      {
        who: 'odran',
        backs: ['pray', 'pray'],
        says: 'A prayer costs nothing. Closing the port costs a fortune.',
      },
      {
        who: 'tomas',
        backs: ['physicians', 'physicians'],
        says: 'Send the physicians. The harbour folk need tending, not locking in.',
      },
    ],
    principle: 'base-rates',
    lesson:
      'Most summer fevers pass. The Chaplain hears the streets, and knows when one is different.',
  },
  {
    id: 'festival',
    kind: 'people',
    domain: 'people',
    title: "The temple's festival",
    text: 'Mother Ancel asks the crown to pay for a winter festival at the temple: 200 crowns, with bread for every household.',
    seasons: ['autumn', 'winter'],
    fact: {
      chance: 0.5,
      reveal: [
        'The people were weary, and the festival lifted them.',
        'The people were content, festival or no festival.',
      ],
    },
    options: [
      {
        id: 'festival',
        label: 'Pay for the festival',
        decree: "pay for the temple's winter festival",
        now: { gold: -200, happiness: 4 },
        ifTrue: { stability: 7 },
        outcome: [
          'The festival lifted a weary kingdom.',
          'A fine festival, mostly for the temple.',
        ],
      },
      {
        id: 'villages',
        label: 'A feast in each village instead',
        decree: 'pay for a feast in each village',
        now: { gold: -120, happiness: 3 },
        ifTrue: { stability: 2 },
        ifFalse: { happiness: 2 },
        outcome: [
          'The feasts helped, but the villages wanted more.',
          'Every village had its feast, and the temple sulked.',
        ],
      },
      {
        id: 'none',
        label: 'No festival this year',
        decree: 'hold no festival this year',
        ifTrue: { happiness: -5 },
        outcome: ['The winter felt longer than ever.', 'No one missed it but the temple.'],
      },
    ],
    advice: [
      {
        who: 'ancel',
        backs: ['festival', 'festival'],
        says: "The people need the temple's festival more than ever.",
      },
      {
        who: 'tomas',
        backs: ['villages', 'villages'],
        says: 'Not at the temple. Bring a feast to every village, where the people are.',
      },
      {
        who: 'wren',
        backs: ['festival', 'none'],
        says: [
          'There is grumbling in every tavern in Crown Vale.',
          'The taverns are cheerful. No one is asking for a festival but the temple.',
        ],
      },
    ],
    principle: 'gain',
    lesson:
      "Every remedy the Chaplain offers involves the temple. Sometimes it's still the right one.",
  },
  {
    id: 'preacher',
    kind: 'people',
    domain: 'people',
    title: 'A wandering preacher',
    text: "A preacher in the Riverholds rails against the crown's taxes on every market day.",
    from: 3,
    fact: {
      chance: 0.45,
      reveal: ['Half the Riverholds came to hear him.', 'He preached to a handful of drunks.'],
    },
    options: [
      {
        id: 'arrest',
        label: 'Arrest him',
        decree: 'arrest the preacher',
        ifTrue: { happiness: -6, stability: -6 },
        ifFalse: { happiness: -1 },
        outcome: ['The arrest made him a martyr.', 'The market went quiet, and no one missed him.'],
      },
      {
        id: 'hear',
        label: 'Invite him to court, and hear him',
        decree: 'invite the preacher to court, and hear what he has to say',
        now: { gold: -50 },
        ifTrue: { happiness: 5, stability: 3 },
        ifFalse: { happiness: -2 },
        outcome: [
          'The crown listened, and the Riverholds noticed.',
          'The crown gave a stage to a man nobody followed.',
        ],
      },
      {
        id: 'ignore',
        label: 'Ignore him',
        decree: 'leave the preacher to preach',
        ifTrue: { stability: -5 },
        outcome: ['His following grew all season.', 'He preached, and nobody listened.'],
      },
    ],
    advice: [
      {
        who: 'ancel',
        backs: ['arrest', 'arrest'],
        says: 'He preaches against the temple too. Silence him.',
      },
      {
        who: 'wren',
        backs: ['hear', 'ignore'],
        says: [
          'Half the Riverholds goes to hear him every market day.',
          'He preaches to a handful of drunks. Let him.',
        ],
      },
      {
        who: 'tomas',
        backs: ['hear', 'ignore'],
        says: [
          "The farmers listen to him. Hear what they're hearing.",
          "Let him talk. Nobody's listening.",
        ],
      },
    ],
    principle: 'dissent',
    lesson: 'Hearing dissent costs little. Silencing it can cost a lot.',
  },
  {
    id: 'guilds',
    kind: 'people',
    domain: 'people',
    title: "The guilds' charter",
    text: "Crown Vale's guilds ask for a charter to set their own prices. They offer the crown a fee of 200 crowns.",
    from: 6,
    fact: {
      chance: 0.5,
      reveal: ['The guilds raised their prices.', 'The guilds kept prices fair.'],
    },
    options: [
      {
        id: 'grant',
        label: 'Grant the charter',
        decree: "grant the guilds' charter",
        now: { gold: 200, set: ['charter'] },
        ifTrue: { happiness: -10, stability: -3 },
        ifFalse: { happiness: 3, gold: 100 },
        outcome: ['The price of bread doubled.', 'The guilds kept their word, and trade grew.'],
      },
      {
        id: 'year',
        label: 'Grant it for one year',
        decree: "grant the guilds' charter for one year",
        now: { gold: 80 },
        ifTrue: { happiness: -4 },
        ifFalse: { happiness: 1 },
        outcome: [
          'Prices rose, but the charter ends next year.',
          'A good year. The charter can be renewed.',
        ],
      },
      {
        id: 'refuse',
        label: 'Refuse',
        decree: "refuse the guilds' charter",
        now: { happiness: -2 },
        outcome: [
          'The guilds sulked, and prices stayed where they were.',
          'The guilds sulked, and fair prices stayed unwritten.',
        ],
      },
    ],
    advice: [
      {
        who: 'odran',
        backs: ['grant', 'grant'],
        says: "The charter's fee is two hundred crowns. Take it.",
      },
      {
        who: 'ancel',
        backs: ['year', 'grant'],
        says: [
          "The bakers' guild already talks of doubling the price of bread.",
          'The guilds have kept fair prices for a generation.',
        ],
      },
      {
        who: 'tomas',
        backs: ['refuse', 'refuse'],
        says: 'Prices have always been set at the market cross. Keep it that way.',
      },
    ],
    principle: 'undo',
    lesson: "A charter for one year can be taken back. A charter for ever can't.",
  },
];
