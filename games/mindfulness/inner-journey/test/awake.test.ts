import { describe, expect, it } from 'vitest';
import { keepAwake } from '../src/ui/awake.ts';

/** A screen that writes down what it's asked, and answers when it's told to. */
function screen() {
  const said: string[] = [];
  let answer: { yes: () => void; no: () => void } | undefined;
  const lock = {
    request: (kind: string) => {
      said.push(`on: ${kind}`);
      return new Promise((resolve, reject) => {
        const release = () => Promise.resolve(void said.push('off'));
        answer = { yes: () => resolve({ release }), no: () => reject(new Error('Low battery')) };
      });
    },
  } as unknown as WakeLock;
  const settled = () => new Promise((resolve) => setTimeout(resolve));
  return { said, lock, yes: () => (answer!.yes(), settled()), no: () => (answer!.no(), settled()) };
}

describe('the screen, while someone sits', () => {
  it('stays on until they get up', async () => {
    const { said, lock, yes } = screen();
    const letGo = keepAwake(lock);
    await yes();
    expect(said).toEqual(['on: screen']);
    letGo();
    expect(said).toEqual(['on: screen', 'off']);
  });

  it('may sleep again even if the answer came late', async () => {
    const { said, lock, yes } = screen();
    keepAwake(lock)();
    expect(said).toEqual(['on: screen']);
    await yes();
    expect(said).toEqual(['on: screen', 'off']);
  });

  it('does what it always does when the browser says no, or can’t', async () => {
    const { said, lock, no } = screen();
    const letGo = keepAwake(lock);
    await no();
    letGo();
    expect(said).toEqual(['on: screen']);
    expect(() => keepAwake(null as unknown as WakeLock)()).not.toThrow();
  });
});
