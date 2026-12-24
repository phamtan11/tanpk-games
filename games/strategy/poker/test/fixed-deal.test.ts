import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { cardCode, newDeck } from '../src/logic/cards.ts';
import { fixedDeals, parseAction, tableRandom } from '../src/ui/random.ts';

describe('the fixed deal, for e2e tests only', () => {
  it('reads the actions a test scripts', () => {
    expect(parseAction('fold')).toEqual({ kind: 'fold' });
    expect(parseAction(' all-in ')).toEqual({ kind: 'all-in' });
    expect(parseAction('raise 60')).toEqual({ kind: 'raise', to: 60 });
    expect(parseAction('bet 120')).toEqual({ kind: 'bet', to: 120 });
    expect(() => parseAction('bet')).toThrow(/No amount/);
    expect(() => parseAction('shove')).toThrow(/Not an action/);
  });

  it('deals each fixed deck in turn, then shuffles', () => {
    const rng = fixedDeals({ button: 3, decks: ['Ah Qh 7c 2d'] }, createRng(1));
    expect(rng.int(0, 4)).toBe(3);
    const first = rng.shuffle(newDeck());
    expect(first.slice(0, 4).map(cardCode)).toEqual(['Ah', 'Qh', '7c', '2d']);
    expect(new Set(first.map(cardCode)).size).toBe(52);
    const second = rng.shuffle(newDeck());
    expect(second).toHaveLength(52);
    expect(second.slice(0, 4).map(cardCode)).not.toEqual(['Ah', 'Qh', '7c', '2d']);
    // Without a fixed button, the first one is drawn.
    const drawn = fixedDeals({}, createRng(1)).int(0, 4);
    expect(drawn).toBeGreaterThanOrEqual(0);
    expect(drawn).toBeLessThanOrEqual(4);
  });

  it('is never read outside the e2e build', () => {
    (globalThis as { __TANPK_POKER__?: unknown }).__TANPK_POKER__ = { actions: ['fold'], pace: 1 };
    const random = tableRandom();
    expect(random.scripted()).toBeUndefined();
    expect(random.pace).toBeUndefined();
    delete (globalThis as { __TANPK_POKER__?: unknown }).__TANPK_POKER__;
  });
});
