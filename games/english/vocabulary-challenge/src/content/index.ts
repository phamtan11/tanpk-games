/** Every pack, in the order the pack picker shows them. */
import { codeReview } from './code-review.ts';
import { incidents } from './incidents.ts';
import { meetings } from './meetings.ts';
import type { Pack } from './types.ts';

export const packs: readonly Pack[] = [meetings, codeReview, incidents];

export function findPack(id: string): Pack | undefined {
  return packs.find((pack) => pack.id === id);
}
