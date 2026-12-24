/**
 * The four styles and the three difficulties (docs/poker-concept.md, Opponents). A style is six
 * numbers from 0 to 1 (spec §16.4); a difficulty decides what an opponent knows how to use.
 * The numbers are tuned with the batch script against the VPIP and PFR targets.
 */
import type { Style } from '../players.ts';
import type { Difficulty } from '../session.ts';

export interface Personality {
  /** The share of starting hands it folds when nobody has raised. */
  readonly tightness: number;
  /** When it plays, how often it bets or raises rather than checks or calls. */
  readonly aggression: number;
  /** How often it bets with a weak hand. */
  readonly bluffFrequency: number;
  /** The least hand strength it calls with, before pot odds adjust it. */
  readonly callingThreshold: number;
  /** How often a hand it plays raises rather than calls. */
  readonly raiseFrequency: number;
  /** How much of its stack it risks without the best hand. */
  readonly riskTolerance: number;
}

export const PERSONALITIES: Readonly<Record<Style, Personality>> = {
  conservative: {
    tightness: 0.8,
    aggression: 0.3,
    bluffFrequency: 0.05,
    callingThreshold: 0.6,
    raiseFrequency: 0.65,
    riskTolerance: 0.2,
  },
  aggressive: {
    tightness: 0.62,
    aggression: 0.85,
    bluffFrequency: 0.3,
    callingThreshold: 0.4,
    raiseFrequency: 0.8,
    riskTolerance: 0.75,
  },
  casual: {
    tightness: 0.45,
    aggression: 0.35,
    bluffFrequency: 0.15,
    callingThreshold: 0.25,
    raiseFrequency: 0.2,
    riskTolerance: 0.6,
  },
  strategic: {
    tightness: 0.72,
    aggression: 0.6,
    bluffFrequency: 0.15,
    callingThreshold: 0.5,
    raiseFrequency: 0.75,
    riskTolerance: 0.45,
  },
};

export interface Level {
  /** Deals simulated after the flop: 0 judges the made hand alone. */
  readonly deals: number;
  readonly potOdds: boolean;
  readonly position: boolean;
  /** Sizes bets against the effective stack, and goes all in when little would be left. */
  readonly effectiveStack: boolean;
  /** Adjusts calls to how aggressive the bettor has been this session. */
  readonly reads: boolean;
  /**
   * Narrows each opponent's possible starting hands by how they played before the flop: a raise
   * means a stronger hand than a call.
   */
  readonly ranges: boolean;
  /** The share of decisions made at random among the legal actions. */
  readonly random: number;
  /** Bluffs at the personality's frequency. Easy never bluffs on purpose. */
  readonly bluffs: boolean;
  /** Bets and raises with draws. */
  readonly semiBluffs: boolean;
  /** Picks bet sizes without regard to its hand, and sometimes checks a very strong one. */
  readonly disguise: boolean;
}

export const LEVELS: Readonly<Record<Difficulty, Level>> = {
  easy: {
    deals: 0,
    potOdds: false,
    position: false,
    effectiveStack: false,
    reads: false,
    ranges: false,
    random: 0.3,
    bluffs: false,
    semiBluffs: false,
    disguise: false,
  },
  normal: {
    deals: 300,
    potOdds: true,
    position: true,
    effectiveStack: false,
    reads: false,
    ranges: false,
    random: 0,
    bluffs: true,
    semiBluffs: false,
    disguise: false,
  },
  hard: {
    deals: 1000,
    potOdds: true,
    position: true,
    effectiveStack: true,
    reads: true,
    ranges: true,
    random: 0,
    bluffs: true,
    semiBluffs: true,
    disguise: true,
  },
};

/**
 * What each style should look like at Normal, over many hands: VPIP, how often it puts chips in
 * before the flop when it doesn't have to, and PFR, how often it raises before the flop.
 */
export const TARGETS: Readonly<
  Record<
    Style,
    { readonly vpip: readonly [number, number]; readonly pfr: readonly [number, number] }
  >
> = {
  conservative: { vpip: [0.12, 0.2], pfr: [0.08, 0.14] },
  aggressive: { vpip: [0.28, 0.4], pfr: [0.22, 0.32] },
  casual: { vpip: [0.4, 0.6], pfr: [0.05, 0.15] },
  strategic: { vpip: [0.2, 0.28], pfr: [0.15, 0.22] },
};
