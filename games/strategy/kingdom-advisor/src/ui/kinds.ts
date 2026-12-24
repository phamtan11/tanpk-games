import type { CouncilEvent } from '../content/types.ts';
import type { IconName } from './art/icons.ts';

/** What kind of matter an event is, as a word and an icon. Harvests show a sheaf. */
const KINDS: Record<CouncilEvent['kind'], [IconName, string]> = {
  economy: ['gold', 'The treasury'],
  military: ['swords', 'War'],
  diplomacy: ['diplomacy', 'Diplomacy'],
  people: ['happiness', 'The people'],
};

export const kindIcon = (e: CouncilEvent): IconName =>
  e.domain === 'food' ? 'food' : KINDS[e.kind][0];
export const kindLabel = (e: CouncilEvent): string =>
  e.domain === 'food' ? 'Harvest' : KINDS[e.kind][1];
