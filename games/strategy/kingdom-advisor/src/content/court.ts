/**
 * The council, the neighbours, the principles the Chronicle names, and the titles a reign can
 * end with. docs/kingdom-advisor-concept.md, "The council" and "Scoring and outcomes".
 */
import type { Advisor, Neighbour, Principle, Title } from './types.ts';

/**
 * Six advisors. Each is reliable in their own domain and less so elsewhere; Wren is middling
 * everywhere. Their agendas are written into the events, as advice that doesn't change with
 * what they believe.
 */
export const ADVISORS: readonly Advisor[] = [
  {
    id: 'odran',
    name: 'Odran',
    role: 'the Treasurer',
    wants: 'a full treasury',
    reliability: { gold: 0.85, food: 0.5, war: 0.45, neighbours: 0.55, people: 0.35 },
  },
  {
    id: 'brenna',
    name: 'Brenna',
    role: 'the Marshal',
    wants: 'a bigger army',
    reliability: { gold: 0.4, food: 0.45, war: 0.85, neighbours: 0.35, people: 0.4 },
  },
  {
    id: 'ilse',
    name: 'Ilse',
    role: 'the Envoy',
    wants: 'peace, and her standing abroad',
    reliability: { gold: 0.55, food: 0.45, war: 0.45, neighbours: 0.8, people: 0.55 },
  },
  {
    id: 'tomas',
    name: 'Tomas',
    role: 'the Steward',
    wants: 'full granaries and a calm countryside',
    reliability: { gold: 0.5, food: 0.85, war: 0.45, neighbours: 0.4, people: 0.6 },
  },
  {
    id: 'ancel',
    name: 'Mother Ancel',
    role: 'the Chaplain',
    wants: "the temple's influence",
    reliability: { gold: 0.4, food: 0.55, war: 0.4, neighbours: 0.5, people: 0.8 },
  },
  {
    id: 'wren',
    name: 'Wren',
    role: 'the Spymaster',
    wants: 'to be needed',
    reliability: { gold: 0.65, food: 0.65, war: 0.65, neighbours: 0.65, people: 0.65 },
  },
];

export const NEIGHBOURS: readonly Neighbour[] = [
  {
    id: 'sael',
    name: 'Sael',
    character: 'A republic of river merchants. It keeps its word, and its accounts.',
    relation: 80,
    trade: true,
    tradeIncome: 120,
  },
  {
    id: 'kerrowan',
    name: 'Kerrowan',
    character: 'A kingdom of bankers and vineyards. It lends to everyone, and forgets nothing.',
    relation: 60,
    trade: false,
    tradeIncome: 60,
  },
  {
    id: 'dunmarch',
    name: 'Dunmarch',
    character: 'Hill clans under one war-chief. Proud, poor, and close.',
    relation: 30,
    trade: false,
    tradeIncome: 80,
  },
];

export const PRINCIPLES: readonly Principle[] = [
  { id: 'gain', name: 'Ask what the advisor gains' },
  { id: 'second-order', name: 'Look past the first effect' },
  { id: 'opportunity-cost', name: "Every choice costs the one you didn't make" },
  { id: 'undo', name: 'Know which decisions you can undo' },
  { id: 'base-rates', name: 'Ask how often this usually happens' },
  { id: 'sunk-cost', name: "What's spent is spent" },
  { id: 'dissent', name: 'Hear the dissent' },
];

/** In the order they're checked: the first that fits is the reign's title. */
export const TITLES: readonly Title[] = [
  {
    id: 'overthrown',
    name: 'the Overthrown',
    epitaph: 'Stability fell to nothing, and the people took the gates.',
    rule: 'Stability reaches 0.',
  },
  {
    id: 'bankrupt',
    name: 'the Debtor',
    epitaph: 'Two seasons of empty coffers, and the court left with the bankers.',
    rule: 'The treasury is in debt at the end of two seasons running.',
  },
  {
    id: 'golden',
    name: 'the Golden',
    epitaph: 'Filled the treasury, and counted it twice.',
    rule: 'Gold ended at 2,500 crowns or more.',
  },
  {
    id: 'beloved',
    name: 'the Beloved',
    epitaph: 'The people sang for this ruler, and meant it.',
    rule: 'Happiness ended at 70 or more.',
  },
  {
    id: 'iron',
    name: 'the Iron',
    epitaph: 'Kept the strongest army Halvorne has known.',
    rule: 'Military ended at 80 or more.',
  },
  {
    id: 'peacemaker',
    name: 'the Peacemaker',
    epitaph: 'Left three neighbours at peace, and the borders quiet.',
    rule: 'Every neighbour Friendly or better, and the raids at 1 or less.',
  },
  {
    id: 'prudent',
    name: 'the Prudent',
    epitaph: 'Heard every voice, and asked each what it wanted.',
    rule: 'At least 60% of the advice you followed held up, and stability ended at 55 or more.',
  },
  {
    id: 'steady',
    name: 'the Steady',
    epitaph: 'Twelve seasons without a fall.',
    rule: 'Stability ended at 50 or more.',
  },
  {
    id: 'lucky',
    name: 'the Lucky',
    epitaph: 'Held the throne, though no one knows quite how.',
    rule: 'Every other reign that lasts twelve seasons.',
  },
];
