import { dayOf, type Day } from '@tanpk-games/platform';

/** Today in the player's time zone: the day a session starts on. */
export const today = (): Day => dayOf(new Date());
