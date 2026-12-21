import type { Scene } from './types.ts';
import { WEEK_1 } from './week1.ts';
import { WEEK_2 } from './week2.ts';
import { WEEK_3 } from './week3.ts';

export { CAST, FOCUSES, PRINCIPLES } from './cast.ts';
export { ENDINGS } from './endings.ts';
export { FLAGS, type Flag } from './flags.ts';
export { FRIDAY_RULES } from './fridays.ts';

/** Every scene, in the order they happen in a week: a week's draw keeps this order. */
export const SCENES: readonly Scene[] = [...WEEK_1, ...WEEK_2, ...WEEK_3];
