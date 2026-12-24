/**
 * Plays thousands of hands of random legal actions, and checks what must always hold: chips are
 * never made or lost, every card is dealt once, the seat to act can act, every hand ends, and
 * every pot goes to players who could win it. POKER_HANDS sets how many (10,000 by default).
 */
import { createRng, type Rng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { cardCode, newDeck } from '../src/logic/cards.ts';
import {
  apply,
  legalActions,
  newHand,
  stacksAfter,
  type Action,
  type Hand,
  type Legal,
} from '../src/logic/hand.ts';

import { SLOW } from './helpers.ts';

const HANDS = Number(process.env.POKER_HANDS ?? 10_000);

function randomAction(legal: Legal, rng: Rng): Action {
  const options: Action[] = [];
  if (legal.fold) options.push({ kind: 'fold' });
  if (legal.check) options.push({ kind: 'check' });
  if (legal.call !== null) options.push({ kind: 'call' }, { kind: 'call' });
  if (legal.bet) options.push({ kind: 'bet', to: rng.int(legal.bet.min, legal.bet.max) });
  if (legal.raise) options.push({ kind: 'raise', to: rng.int(legal.raise.min, legal.raise.max) });
  if (legal.allIn !== null && rng.next() < 0.3) options.push({ kind: 'all-in' });
  return options[rng.int(0, options.length - 1)]!;
}

const chipsIn = (h: Hand) => h.seats.reduce((sum, s) => sum + s.stack + s.total, 0);

describe(`${HANDS.toLocaleString('en')} random hands`, () => {
  it(
    'keep every rule that must always hold',
    () => {
      const rng = createRng(20261224);
      let showdowns = 0;
      let sidePots = 0;
      for (let n = 0; n < HANDS; n++) {
        // Mostly five seats in play, sometimes short stacks or empty seats.
        const stacks = Array.from({ length: 5 }, () => {
          const r = rng.next();
          return r < 0.1 ? 0 : r < 0.4 ? rng.int(1, 120) : rng.int(200, 3000);
        });
        if (stacks.filter((s) => s > 0).length < 2) stacks[0] = stacks[1] = 500;
        const total = stacks.reduce((a, b) => a + b, 0);
        let h = newHand({
          stacks,
          button: rng.int(0, 4),
          blinds: { small: 10, big: 20 },
          deck: rng.shuffle(newDeck()),
        });

        let actions = 0;
        while (!h.result) {
          expect(chipsIn(h)).toBe(total);
          const legal = legalActions(h)!;
          expect(h.seats[legal.seat]!.status).toBe('active');
          const out = apply(h, legal.seat, randomAction(legal, rng));
          if (!out.ok) throw new Error(`hand ${n}: ${out.error.message}`);
          h = out.hand;
          actions++;
          if (actions > 200) throw new Error(`hand ${n} never ended`);
        }

        const after = stacksAfter(h);
        expect(after.reduce((a, b) => a + b, 0)).toBe(total);
        expect(after.every((s) => s >= 0)).toBe(true);
        const dealt = [...h.holes.flat(), ...h.board, ...h.deck].map(cardCode);
        expect(new Set(dealt).size).toBe(52);
        for (const pot of h.result.pots) {
          expect(pot.winners.length).toBeGreaterThan(0);
          expect(pot.winners.every((w) => pot.eligible.includes(w))).toBe(true);
          expect(pot.shares.reduce((a, b) => a + b, 0)).toBe(pot.amount);
          expect(Math.max(...pot.shares) - Math.min(...pot.shares)).toBeLessThanOrEqual(1);
        }
        if (h.result.showdown) {
          showdowns++;
          expect(h.board).toHaveLength(5);
        }
        if (h.result.pots.filter((p) => p.eligible.length > 1).length > 1) sidePots++;
      }
      // The random players must reach the cases that matter, not only fold.
      expect(showdowns).toBeGreaterThan(HANDS / 10);
      expect(sidePots).toBeGreaterThan(HANDS / 100);
    },
    SLOW,
  );
});
