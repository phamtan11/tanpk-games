/**
 * Work that can be laid down and taken up again, so that a large island grows between the frames
 * instead of stopping the picture. It's written as a generator that stops for a breath after
 * about a millisecond's work.
 */
export type Slowly<T> = Generator<undefined, T, undefined>;

/** Does all of it now. */
export function atOnce<T>(work: Slowly<T>): T {
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}

/** Does some of it: as much as fits before `late` says so. Returns true when it's all done. */
export function forAWhile(work: Slowly<unknown>, late: () => boolean): boolean {
  do {
    if (work.next().done) return true;
  } while (!late());
  return false;
}
