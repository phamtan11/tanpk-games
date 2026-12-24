import type { CouncilEvent } from '../content/types.ts';
import type { IconName } from './art/icons.ts';

/** What kind of matter an event is, as a word and an icon. Harvests show a sheaf. */
const KINDS: Record<CouncilEvent['kind'], [IconName, string]> = {
  economy: ['gold', 'Ngân khố'],
  military: ['swords', 'Chiến sự'],
  diplomacy: ['diplomacy', 'Ngoại giao'],
  people: ['happiness', 'Dân chúng'],
};

export const kindIcon = (e: CouncilEvent): IconName =>
  e.domain === 'food' ? 'food' : KINDS[e.kind][0];
export const kindLabel = (e: CouncilEvent): string =>
  e.domain === 'food' ? 'Mùa màng' : KINDS[e.kind][1];
