/**
 * Where the table's randomness comes from. In play, the deal and the opponents' choices use
 * crypto.getRandomValues (docs/poker-concept.md, Tech). Only the e2e build lets a test fix them,
 * through `window.__TANPK_POKER__`, so it knows who wins: production code never reads it, and
 * the bundler drops this branch from it.
 */
import { createRng, type Rng } from '@tanpk-games/platform';
import { cryptoRng, newDeck, parseCards, sameCard } from '../logic/cards.ts';
import type { Action } from '../logic/hand.ts';

/** What an e2e test can fix. */
export interface Fixed {
  /** The first hand's button. */
  readonly button?: number;
  /**
   * Each hand's cards, in dealing order: two for each seat in play, in seat order, then the
   * board. The rest of the deck follows. Hands after the last deck are shuffled from `seed`.
   */
  readonly decks?: readonly string[];
  /** Seeds the shuffles after `decks`, and the opponents' choices. */
  readonly seed?: number;
  /** The opponents' actions, in order. Past the end, they decide for themselves. */
  readonly actions?: readonly string[];
  /** How long an opponent takes to act, in milliseconds. */
  readonly pace?: number;
}

export interface TableRandom {
  /** Shuffles each hand's deck and draws the first button. */
  readonly deals: Rng;
  /** The opponents' choices. */
  readonly decisions: Rng;
  /** The next scripted opponent action, if a test set one. */
  readonly scripted: () => Action | undefined;
  /** A fixed pace in milliseconds, if a test set one. */
  readonly pace: number | undefined;
}

/** Reads "fold", "check", "call", "all-in", "bet 120" or "raise 60". */
export function parseAction(text: string): Action {
  const [kind, amount] = text.trim().split(/\s+/);
  if (kind === 'bet' || kind === 'raise') {
    const to = Number(amount);
    if (!Number.isInteger(to) || to <= 0) throw new SyntaxError(`No amount: ${text}`);
    return { kind, to };
  }
  if (kind === 'fold' || kind === 'check' || kind === 'call' || kind === 'all-in') return { kind };
  throw new SyntaxError(`Not an action: ${text}`);
}

/** A source that deals the fixed decks first, then shuffles with `rng`. */
export function fixedDeals(fixed: Fixed, rng: Rng): Rng {
  const decks = [...(fixed.decks ?? [])];
  return {
    next: () => rng.next(),
    int: (min, max) => (fixed.button === undefined ? rng.int(min, max) : fixed.button),
    shuffle<T>(items: readonly T[]): T[] {
      const text = decks.shift();
      if (text === undefined) return rng.shuffle(items);
      const wanted = parseCards(text);
      const rest = newDeck().filter((c) => !wanted.some((w) => sameCard(w, c)));
      return [...wanted, ...rest] as T[];
    },
  };
}

export function tableRandom(): TableRandom {
  const fixed: Fixed | undefined = __TANPK_E2E__
    ? (globalThis as { __TANPK_POKER__?: Fixed }).__TANPK_POKER__
    : undefined;
  if (!fixed) {
    return {
      deals: cryptoRng(),
      decisions: cryptoRng(),
      scripted: () => undefined,
      pace: undefined,
    };
  }
  const seed = fixed.seed ?? 1;
  const actions = (fixed.actions ?? []).map(parseAction);
  return {
    deals: fixedDeals(fixed, createRng(seed)),
    decisions: createRng(seed + 1),
    scripted: () => actions.shift(),
    pace: fixed.pace,
  };
}
