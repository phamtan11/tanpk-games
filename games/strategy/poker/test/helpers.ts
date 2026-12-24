import { expect } from 'vitest';
import { newDeck, parseCards, sameCard, type Card } from '../src/logic/cards.ts';
import { apply, type Action, type Hand } from '../src/logic/hand.ts';

/**
 * A deck that deals the given hole cards to the seats in play, in seat order, then the board.
 * The rest of the deck follows in a fixed order.
 */
export function deckFor(holes: readonly string[], board = ''): Card[] {
  const wanted = [...holes.flatMap((h) => parseCards(h)), ...parseCards(board)];
  const rest = newDeck().filter((c) => !wanted.some((w) => sameCard(w, c)));
  return [...wanted, ...rest];
}

/** Applies actions in turn, failing the test if one is refused. */
export function play(hand: Hand, ...steps: [seat: number, action: Action][]): Hand {
  let h = hand;
  for (const [seat, action] of steps) {
    const out = apply(h, seat, action);
    if (!out.ok) expect.fail(`seat ${seat} ${JSON.stringify(action)}: ${out.error.message}`);
    h = out.hand;
  }
  return h;
}

/**
 * A timeout for tests that simulate many deals or play many hands: they take a few seconds, and
 * several times longer under coverage beside the other test files.
 */
export const SLOW = 30_000;

export const fold = { kind: 'fold' } as const;
export const check = { kind: 'check' } as const;
export const call = { kind: 'call' } as const;
export const allIn = { kind: 'all-in' } as const;
export const bet = (to: number) => ({ kind: 'bet', to }) as const;
export const raise = (to: number) => ({ kind: 'raise', to }) as const;
