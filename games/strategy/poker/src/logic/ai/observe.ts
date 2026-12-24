/**
 * What an opponent can see when it's its turn (spec §16.1; docs/poker-concept.md, What an
 * opponent can see): its own two cards and everything public. Never the hand itself, the deck or
 * anyone else's cards, so a decision can't depend on them.
 */
import type { Card } from '../cards.ts';
import {
  legalActions,
  potSize,
  type Legal,
  type PublicAction,
  type Seat,
  type Street,
  type Hand,
} from '../hand.ts';

export interface Observation {
  readonly seat: number;
  /** Its own two cards. */
  readonly hole: readonly Card[];
  readonly board: readonly Card[];
  readonly street: Exclude<Street, 'showdown'>;
  readonly button: number;
  readonly bigBlind: number;
  /**
   * Where it sits for the betting after the flop, among the players still in: 0 acts first,
   * 1 acts last (the button, or the nearest seat before it).
   */
  readonly position: number;
  /** Every chip in the middle, this street's bets included. */
  readonly pot: number;
  /** Chips it must add to call: 0 when it can check. */
  readonly toCall: number;
  /** The street's highest bet. */
  readonly bet: number;
  /** Chips behind. */
  readonly stack: number;
  /** Chips it has put in this street, and in this hand. */
  readonly inStreet: number;
  readonly committed: number;
  /**
   * The most it can lose or win from one opponent from here: the smaller of its chips and the
   * largest of theirs, counting this street's bets.
   */
  readonly effectiveStack: number;
  /** Players still in the hand besides it, all in or not. */
  readonly opponents: number;
  readonly legal: Legal;
  /** Every public action of the hand so far, blinds first. */
  readonly log: readonly PublicAction[];
  /** Every seat's chips and status: public at a real table. */
  readonly seats: readonly Seat[];
}

const live = (s: Seat) => s.status === 'active' || s.status === 'all-in';

/** The observation for the seat to act. Throws if the hand is over. */
export function observe(hand: Hand): Observation {
  const legal = legalActions(hand);
  if (!legal) throw new Error('observe: the hand is over');
  const seat = legal.seat;
  const me = hand.seats[seat]!;
  const n = hand.seats.length;

  // Seats still in, in the order they act after the flop: left of the button first.
  const order: number[] = [];
  for (let step = 1; step <= n; step++) {
    const i = (hand.button + step) % n;
    if (live(hand.seats[i]!)) order.push(i);
  }
  const position = order.length > 1 ? order.indexOf(seat) / (order.length - 1) : 1;
  const others = hand.seats.filter((s, i) => i !== seat && live(s));
  const reach = (s: Seat) => s.stack + s.street;
  const effectiveStack = Math.min(reach(me), Math.max(0, ...others.map(reach)));

  return {
    seat,
    hole: hand.holes[seat]!,
    board: hand.board,
    street: hand.street as Observation['street'],
    button: hand.button,
    bigBlind: hand.blinds.big,
    position,
    pot: potSize(hand),
    toCall: Math.max(0, hand.bet - me.street),
    bet: hand.bet,
    stack: me.stack,
    inStreet: me.street,
    committed: me.total,
    effectiveStack,
    opponents: others.length,
    legal,
    log: hand.log,
    seats: hand.seats,
  };
}
