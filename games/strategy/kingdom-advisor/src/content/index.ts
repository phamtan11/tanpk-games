import { DIPLOMACY } from './diplomacy.ts';
import { ECONOMY } from './economy.ts';
import { MILITARY } from './military.ts';
import { PEOPLE } from './people.ts';
import type { CouncilEvent } from './types.ts';

export { ADVISORS, NEIGHBOURS, PRINCIPLES, TITLES } from './court.ts';

/** Every event. A reign draws 12 to 18 of them, from its seed. */
export const EVENTS: readonly CouncilEvent[] = [...ECONOMY, ...MILITARY, ...DIPLOMACY, ...PEOPLE];
