/** Eight events about gold and food. */
import type { CouncilEvent } from './types.ts';

export const ECONOMY: readonly CouncilEvent[] = [
  {
    id: 'granaries',
    kind: 'economy',
    domain: 'food',
    title: 'The northern granaries',
    text: "The northern granaries are half empty after a long winter. Sael's merchants have grain to sell, at this spring's price.",
    seasons: ['spring'],
    first: true,
    fact: {
      chance: 0.5,
      reveal: [
        "Sael's own harvest had failed, and grain prices rose all summer.",
        "Sael's barns were full, and grain prices fell by summer.",
      ],
    },
    options: [
      {
        id: 'now',
        label: 'Buy all the grain now',
        decree: 'buy all the grain the north needs, now',
        now: { gold: -240, food: 3 },
        outcome: [
          'The granaries were full before prices rose.',
          'The granaries filled, at the highest price of the year.',
        ],
      },
      {
        id: 'half',
        label: 'Buy half now, half in summer',
        decree: 'buy half the grain now, and half in summer',
        now: { gold: -120, food: 2 },
        ifTrue: { gold: -180, food: 1 },
        ifFalse: { gold: -80, food: 1 },
        outcome: [
          'The summer half cost far more than the spring half.',
          'The summer half came cheap.',
        ],
      },
      {
        id: 'wait',
        label: 'Wait for summer prices',
        decree: 'buy the grain in summer, when prices fall',
        ifTrue: { gold: -360, food: 3 },
        ifFalse: { gold: -160, food: 3 },
        outcome: [
          'Prices doubled, and the grain cost a fortune.',
          'Prices fell, and the grain came cheap.',
        ],
      },
    ],
    advice: [
      {
        who: 'tomas',
        backs: ['now', 'now'],
        says: 'Buy it now. Empty granaries in spring mean angry villages by summer.',
      },
      {
        who: 'odran',
        backs: ['wait', 'wait'],
        says: 'Prices always fall after the thaw. Wait, and buy cheap in summer.',
      },
      {
        who: 'wren',
        backs: ['now', 'wait'],
        says: [
          "Sael's own fields failed. Its merchants will double the price by summer.",
          "Sael's barns are full. Its merchants will be begging us to buy by summer.",
        ],
      },
    ],
    principle: 'gain',
    lesson:
      'Tomas always wants full granaries, and Odran always wants to wait. Only Wren spoke about Sael.',
  },
  {
    id: 'loan',
    kind: 'economy',
    domain: 'gold',
    title: "Kerrowan's bankers",
    text: "Kerrowan's bankers offer a loan of 1,000 crowns, to be repaid with 150 more in three seasons. The Riverholds want a market road.",
    from: 1,
    fact: {
      chance: 0.5,
      reveal: [
        'The market road brought carts from three kingdoms.',
        'The market road stayed quiet.',
      ],
    },
    options: [
      {
        id: 'road',
        label: 'Borrow, and build the market road',
        decree: 'borrow from Kerrowan, and build the market road',
        now: { gold: 300, relations: { kerrowan: 4 }, set: ['loan'] },
        ifTrue: { gold: 900 },
        ifFalse: { gold: 200 },
        later: { in: 3, effects: { gold: -1150 } },
        outcome: [
          'The road paid back the loan and more.',
          'The road earned little, and the loan still had to be repaid.',
        ],
      },
      {
        id: 'keep',
        label: 'Borrow, and keep it in the treasury',
        decree: 'borrow from Kerrowan, and keep the gold in the treasury',
        now: { gold: 1000, relations: { kerrowan: 4 }, set: ['loan'] },
        later: { in: 3, effects: { gold: -1150 } },
        outcome: [
          'The gold sat in the treasury while others built roads.',
          'The gold sat in the treasury, and cost 150 crowns to keep.',
        ],
      },
      {
        id: 'decline',
        label: 'Decline politely',
        decree: "decline Kerrowan's loan, with thanks",
        now: { relations: { kerrowan: -2 } },
        outcome: [
          'Kerrowan lent to Sael instead, and Sael built the road.',
          'Nothing was lost but a little goodwill.',
        ],
      },
    ],
    advice: [
      {
        who: 'odran',
        backs: ['road', 'decline'],
        says: [
          'The road will pay for itself twice over. Borrow.',
          "Borrowed gold is the dearest gold. The road won't carry enough carts.",
        ],
      },
      {
        who: 'ilse',
        backs: ['road', 'road'],
        says: "Kerrowan's offer is a mark of friendship. Refusing it would be an insult.",
      },
      {
        who: 'wren',
        backs: ['road', 'decline'],
        says: [
          "Kerrowan's merchants already plan to use that road.",
          "Kerrowan's bankers want a hold over us, nothing more.",
        ],
      },
    ],
    principle: 'second-order',
    lesson:
      'A loan is repaid from what it earns. The question was what the road would bring, not what the bankers would lend.',
  },
  {
    id: 'mine',
    kind: 'economy',
    domain: 'gold',
    title: 'The silver seam',
    text: 'Miners in the Riverholds have found a seam of silver. Digging it out would take the crown 400 crowns and a season.',
    from: 2,
    fact: {
      chance: 0.45,
      reveal: ['The seam ran deep into the hill.', 'The seam ran out after a few yards.'],
    },
    options: [
      {
        id: 'dig',
        label: "Dig it out at the crown's cost",
        decree: "dig out the silver seam, at the crown's cost",
        now: { gold: -400 },
        ifTrue: { gold: 1000 },
        ifFalse: { gold: 100 },
        outcome: [
          'The silver filled the treasury.',
          'The seam ran out, and the digging cost more than it found.',
        ],
      },
      {
        id: 'lease',
        label: "Lease it to the miners' guild",
        decree: "lease the silver seam to the miners' guild",
        now: { gold: 150, happiness: 2 },
        outcome: [
          'The guild grew rich on a seam the crown could have dug.',
          'The guild took the risk, and the crown kept its lease.',
        ],
      },
      {
        id: 'leave',
        label: 'Leave it in the ground',
        decree: 'leave the silver in the ground',
        outcome: ['The silver stayed in the hill.', 'Nothing was gained, and nothing was lost.'],
      },
    ],
    advice: [
      {
        who: 'odran',
        backs: ['dig', 'lease'],
        says: [
          'The ore assays rich. Dig it ourselves, and keep every crown.',
          'Lease it. Let the guild take the risk of an empty seam.',
        ],
      },
      { who: 'brenna', backs: ['dig', 'dig'], says: 'Silver buys spears. Dig.' },
      {
        who: 'ancel',
        backs: ['lease', 'lease'],
        says: "The miners' guild is generous to the temple. Let them have it.",
      },
    ],
    principle: 'base-rates',
    lesson: 'A rich find tempts you to bet everything on it. Most seams run out.',
  },
  {
    id: 'fair',
    kind: 'economy',
    domain: 'people',
    title: 'The midsummer fair',
    text: 'Crown Vale asks whether the crown will pay for the midsummer fair this year. A grand fair costs 200 crowns.',
    seasons: ['summer'],
    fact: {
      chance: 0.5,
      reveal: [
        'The villages were restless, and the fair calmed them.',
        'The villages were content, fair or no fair.',
      ],
    },
    options: [
      {
        id: 'grand',
        label: 'Pay for a grand fair',
        decree: 'pay for a grand midsummer fair in Crown Vale',
        now: { gold: -200, happiness: 6 },
        ifTrue: { stability: 8 },
        ifFalse: { stability: 1 },
        outcome: [
          'The fair turned grumbling into dancing.',
          'A fine fair, for people who were happy already.',
        ],
      },
      {
        id: 'modest',
        label: 'A modest fair, blessed by the temple',
        decree: 'pay for a modest fair, blessed by the temple',
        now: { gold: -80, happiness: 3 },
        ifTrue: { stability: 3 },
        ifFalse: { stability: 1 },
        outcome: [
          'The modest fair helped, a little.',
          'A pleasant day, and the temple was pleased.',
        ],
      },
      {
        id: 'none',
        label: 'No fair this year',
        decree: 'hold no fair this year',
        ifTrue: { happiness: -6, stability: -4 },
        outcome: ['The villages took it as a slight.', 'No one much minded.'],
      },
    ],
    advice: [
      {
        who: 'ancel',
        backs: ['modest', 'modest'],
        says: 'Feast with them, and let the temple bless the fair. The people remember who fed them.',
      },
      { who: 'odran', backs: ['none', 'none'], says: 'A fair is gold thrown into the crowd.' },
      {
        who: 'tomas',
        backs: ['grand', 'none'],
        says: [
          'The villages are sore after the spring. Give them a fair to remember.',
          'The fields need hands more than the fair needs crowds. Skip it this year.',
        ],
      },
    ],
    principle: 'opportunity-cost',
    lesson: "Some returns don't show in the ledger, and some costs hide in the details.",
  },
  {
    id: 'salt',
    kind: 'economy',
    domain: 'gold',
    title: 'The salt tax',
    text: "Saltmere's merchants ask the crown to cut the salt tax. They say twice as many carts would come.",
    from: 1,
    fact: {
      chance: 0.5,
      reveal: ['The carts came, and the trade made up the tax.', 'The carts never came.'],
    },
    options: [
      {
        id: 'cut',
        label: 'Cut the salt tax',
        decree: 'cut the salt tax by half',
        now: { happiness: 2 },
        ifTrue: { gold: 300 },
        ifFalse: { gold: -300 },
        outcome: [
          'Twice the carts at half the tax: more gold.',
          'Half the tax on the same carts: less gold.',
        ],
      },
      {
        id: 'keep',
        label: 'Keep the tax as it is',
        decree: 'keep the salt tax as it is',
        outcome: ['Nothing changed, and Sael took the new trade.', 'Nothing changed.'],
      },
      {
        id: 'raise',
        label: 'Raise it',
        decree: 'raise the salt tax',
        now: { gold: 200, happiness: -4 },
        ifTrue: { gold: -200 },
        outcome: [
          "The merchants took their salt to Sael's markets.",
          'The merchants grumbled, and paid.',
        ],
      },
    ],
    advice: [
      {
        who: 'odran',
        backs: ['cut', 'raise'],
        says: [
          'Cut it. Twice the carts at half the tax is more gold.',
          'Salt sells itself. Raise the tax; the merchants will pay.',
        ],
      },
      {
        who: 'tomas',
        backs: ['keep', 'keep'],
        says: 'Leave it as it is. Every change to the salt tax ends in a quarrel.',
      },
      {
        who: 'wren',
        backs: ['cut', 'raise'],
        says: [
          "Saltmere's merchants have buyers waiting in Sael.",
          'The merchants are bluffing. They have nowhere else to sell.',
        ],
      },
    ],
    principle: 'opportunity-cost',
    lesson:
      "Keeping things as they are isn't free: it costs whatever the change would have brought.",
  },
  {
    id: 'drought',
    kind: 'economy',
    domain: 'food',
    title: 'A dry season in the Fenlands',
    text: "The Fenlands haven't had rain in six weeks. The young wheat is turning yellow.",
    seasons: ['spring', 'summer'],
    fact: {
      chance: 0.5,
      reveal: ['The rain came late, and the drought went on.', 'The rain came the next week.'],
    },
    options: [
      {
        id: 'ditches',
        label: 'Dig irrigation ditches',
        decree: 'dig irrigation ditches across the Fenlands',
        now: { gold: -250 },
        ifTrue: { food: 3 },
        ifFalse: { food: 1 },
        outcome: [
          'The ditches saved the harvest.',
          'The ditches helped a little; the rain did the rest.',
        ],
      },
      {
        id: 'pray',
        label: 'Pray for rain at the temple',
        decree: 'call the farmers to pray for rain at the temple',
        now: { gold: -60 },
        ifTrue: { happiness: 2, food: -2 },
        ifFalse: { happiness: 3 },
        outcome: [
          'The prayers comforted the farmers, and the wheat died.',
          'The rain came, and the temple took the credit.',
        ],
      },
      {
        id: 'wait',
        label: 'Wait for the rain',
        decree: 'wait for the rain',
        ifTrue: { food: -2 },
        outcome: ['The wheat died in the fields.', 'The rain came, and nothing was spent.'],
      },
    ],
    advice: [
      {
        who: 'tomas',
        backs: ['ditches', 'wait'],
        says: [
          "The rain isn't coming. Dig the ditches before the seed dies.",
          'The Fenlands always worry in a dry spell. The rain will come.',
        ],
      },
      {
        who: 'ancel',
        backs: ['pray', 'pray'],
        says: 'Bring the farmers to the temple. Heaven listens to a humble kingdom.',
      },
      {
        who: 'odran',
        backs: ['wait', 'wait'],
        says: 'Ditches cost money every year. Wait a week before spending a crown.',
      },
    ],
    principle: 'base-rates',
    lesson:
      'Most dry spells end. The Steward knows the Fenlands, and knows how often they become droughts.',
  },
  {
    id: 'mill',
    kind: 'economy',
    domain: 'food',
    title: 'The new watermill',
    text: 'A millwright from Sael offers to build a new kind of watermill on the Fenland streams. It grinds twice as fast, he says.',
    from: 2,
    fact: {
      chance: 0.55,
      reveal: [
        "The new mill worked on Halvorne's streams.",
        'The streams froze, and the new mill stood still.',
      ],
    },
    options: [
      {
        id: 'build',
        label: 'Build them on every stream',
        decree: 'build the new mills on every Fenland stream',
        now: { gold: -300 },
        ifTrue: { food: 2, gold: 200 },
        ifFalse: { gold: -100 },
        outcome: [
          'The new mills ground flour all year.',
          'The mills froze, and needed costly repairs.',
        ],
      },
      {
        id: 'trial',
        label: 'Build one, as a trial',
        decree: 'build one new mill, as a trial',
        now: { gold: -120 },
        ifTrue: { food: 2 },
        outcome: [
          'The trial mill worked. More could follow.',
          'The trial mill failed, and only one was lost.',
        ],
      },
      {
        id: 'old',
        label: 'Keep the old mills',
        decree: 'keep the old mills',
        outcome: ['The old mills kept grinding, slowly.', 'The old mills kept grinding.'],
      },
    ],
    advice: [
      {
        who: 'tomas',
        backs: ['old', 'old'],
        says: 'The old mills have ground our flour for a hundred years.',
      },
      {
        who: 'odran',
        backs: ['build', 'old'],
        says: [
          'Flour is gold. If it works, it pays for itself in a year.',
          'Three hundred crowns on wheels that may not turn? Keep the old mills.',
        ],
      },
      {
        who: 'wren',
        backs: ['build', 'old'],
        says: [
          "The millwright's mills turn all winter in Sael's rivers. Ours are no different.",
          "Sael's rivers run deep. Our streams freeze. The wheel will stand still half the year.",
        ],
      },
    ],
    principle: 'undo',
    lesson: "A trial can be undone. A mill on every stream can't.",
  },
  {
    id: 'bridge',
    kind: 'economy',
    domain: 'gold',
    title: 'The Riverholds bridge',
    text: 'The bridge at the Riverholds is cracking. Its tolls are a good part of the market income.',
    from: 2,
    fact: {
      chance: 0.5,
      reveal: ['The spring floods were heavy.', 'The spring floods were light.'],
    },
    options: [
      {
        id: 'stone',
        label: 'Rebuild it in stone',
        decree: 'rebuild the Riverholds bridge in stone',
        now: { gold: -400 },
        ifTrue: { gold: 200 },
        ifFalse: { gold: 100 },
        outcome: [
          'The stone bridge stood through the flood, and the tolls kept coming.',
          'A fine stone bridge, for floods that never came.',
        ],
      },
      {
        id: 'timber',
        label: 'Mend it in timber',
        decree: 'mend the Riverholds bridge in timber',
        now: { gold: -120 },
        ifTrue: { gold: -300, happiness: -3 },
        ifFalse: { gold: 100 },
        outcome: [
          'The flood took the timber, and the bridge had to be built twice.',
          'The timber held, at a third of the cost.',
        ],
      },
      {
        id: 'close',
        label: 'Close the bridge',
        decree: 'close the Riverholds bridge',
        now: { gold: -200, happiness: -5 },
        outcome: [
          'The river trade went the long way round.',
          'The river trade went the long way round, for nothing.',
        ],
      },
    ],
    advice: [
      {
        who: 'tomas',
        backs: ['stone', 'stone'],
        says: "Build it in stone. Timber rots in three winters, and the river trade can't wait for a fourth.",
      },
      {
        who: 'odran',
        backs: ['timber', 'timber'],
        says: 'Mend it in timber. Stone is a luxury for a full treasury.',
      },
      {
        who: 'wren',
        backs: ['stone', 'timber'],
        says: [
          'The ice upriver is thick this year. The spring flood will be a big one.',
          'The ice upriver is thin. Timber will hold.',
        ],
      },
    ],
    principle: 'gain',
    lesson:
      'Both the Steward and the Treasurer argued from what they always want. The flood decided it.',
  },
];
