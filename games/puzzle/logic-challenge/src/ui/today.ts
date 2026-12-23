import { dayOf, type Day } from '@tanpk-games/platform';

/** Today in the player's time zone: today's grids change at their midnight. */
export const today = (): Day => dayOf(new Date());
