/**
 * A table of computer players playing on their own: what the tests and the batch script use to
 * measure the styles. The game itself asks for one decision at a time, at the table's pace.
 */
import type { Rng } from '@tanpk-games/platform';
import { apply, type Hand } from '../hand.ts';
import { act, type Acted, type DecideOptions, type Profile } from './decide.ts';

export interface PlayedOut {
  readonly hand: Hand;
  readonly decisions: readonly Acted[];
}

export interface PlayOutOptions extends DecideOptions {
  /** Stop when the flop comes, to measure play before it cheaply. */
  readonly preflopOnly?: boolean;
  /** Called after each decision, with how long it took in milliseconds and the hand it saw. */
  readonly timed?: (ms: number, decision: Acted, hand: Hand) => void;
}

/** Plays the hand to its end, each seat deciding with its own profile. */
export function playOut(
  hand: Hand,
  profiles: readonly Profile[],
  rng: Rng,
  options: PlayOutOptions = {},
): PlayedOut {
  let h = hand;
  const decisions: Acted[] = [];
  const now = () => performance.now();
  while (h.toAct !== null && !(options.preflopOnly && h.street !== 'preflop')) {
    const started = now();
    const decision = act(h, profiles[h.toAct]!, rng, options);
    options.timed?.(now() - started, decision, h);
    const out = apply(h, decision.seat, decision.action);
    if (!out.ok) throw new Error(`seat ${decision.seat}: ${out.error.message}`);
    h = out.hand;
    decisions.push(decision);
  }
  return { hand: h, decisions };
}

export interface PreflopPlay {
  /** The seat had cards. */
  readonly dealt: boolean;
  /** It put chips in before the flop without having to: a call or a raise, not a blind. */
  readonly voluntary: boolean;
  /** It raised before the flop. */
  readonly raised: boolean;
}

/** Each seat's play before the flop, from the public record: the basis of VPIP and PFR. */
export function preflopPlay(hand: Hand): PreflopPlay[] {
  return hand.seats.map((seat, i) => {
    const moves = hand.log.filter((a) => a.seat === i && a.street === 'preflop').map((a) => a.move);
    return {
      dealt: seat.status !== 'out',
      voluntary: moves.some((m) => m === 'call' || m === 'raise' || m === 'bet'),
      raised: moves.some((m) => m === 'raise' || m === 'bet'),
    };
  });
}
