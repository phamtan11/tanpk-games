/**
 * An opponent's decision in words, for the summary after the hand (docs/poker-concept.md,
 * Explaining the game): "Raised before the flop to put the table under pressure". Shown only once
 * the hand is over, and never naming a card.
 */
import type { Decision, Reason } from './decide.ts';

const STREETS: Record<Decision['street'], string> = {
  preflop: 'before the flop',
  flop: 'on the flop',
  turn: 'on the turn',
  river: 'on the river',
};

const VERBS: Record<Decision['action']['kind'], string> = {
  fold: 'Folded',
  check: 'Checked',
  call: 'Called',
  bet: 'Bet',
  raise: 'Raised',
  'all-in': 'Went all in',
};

const WHY: Record<Reason, string> = {
  value: 'with a strong hand',
  pressure: 'to put the table under pressure',
  steal: 'from late position, to take the blinds',
  bluff: 'as a bluff, with a weak hand',
  'semi-bluff': 'with a draw, to win now or improve later',
  trap: 'to hide a strong hand',
  playable: 'with a playable hand',
  'pot-odds': 'because the price was right for its chances',
  committed: 'because most of its chips were already in',
  'pot-control': 'to keep the pot small with a medium hand',
  free: 'to see the flop for free',
  weak: 'with a weak hand',
  'too-expensive': 'because the price was too high for its chances',
  hunch: 'on a hunch',
};

export const reasonText = (d: Pick<Decision, 'action' | 'reason' | 'street'>): string =>
  `${VERBS[d.action.kind]} ${STREETS[d.street]} ${WHY[d.reason]}`;
