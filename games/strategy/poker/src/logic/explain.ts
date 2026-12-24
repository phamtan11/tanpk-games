/**
 * What the table says to the player (docs/poker-concept.md, Explaining the game; Screens): the
 * quick sizes in the raise panel, the pot odds under the buttons, and the summary after a hand,
 * with who won, how each opponent played and a note on your biggest decision.
 */
import { capitalise, cardName, type Card } from './cards.ts';
import { describe, draws, type Evaluation } from './evaluate.ts';
import { potOdds, potSize, type Hand, type HandResult, type Legal, type Street } from './hand.ts';
import { SEATS, YOU } from './players.ts';
import type { Acted } from './ai/decide.ts';
import { reasonText } from './ai/reasons.ts';
import { drawChance, outs } from './ai/strength.ts';

const fmt = (n: number) => n.toLocaleString('en');
const pct = (x: number) => `${Math.round(100 * x)}%`;
const nameOf = (seat: number) => SEATS[seat]?.name ?? `Seat ${seat + 1}`;
const wins = (seat: number) => (seat === YOU ? 'win' : 'wins');

/** "A, B and C". */
function list(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

export interface QuickSize {
  readonly label: string;
  readonly to: number;
}

/**
 * The raise panel's quick sizes, each between the least raise and all in. Before a bet they
 * count in big blinds, facing one in times that bet, and after the flop with no bet in shares of
 * the pot. Pot: call, then raise by the whole pot. Sizes that come out the same are shown once.
 */
export function quickSizes(h: Hand, legal: Legal): QuickSize[] {
  const range = legal.bet ?? legal.raise;
  if (!range) return [];
  const clamp = (to: number) => Math.min(range.max, Math.max(range.min, Math.round(to)));
  const pot = potSize(h);
  const toCall = legal.call ?? 0;
  const sizes: QuickSize[] =
    h.bet === 0
      ? [
          { label: '½ pot', to: clamp(pot / 2) },
          { label: '¾ pot', to: clamp((3 * pot) / 4) },
        ]
      : [
          { label: '2x', to: clamp(2 * h.bet) },
          { label: '2.5x', to: clamp(2.5 * h.bet) },
          { label: '3x', to: clamp(3 * h.bet) },
        ];
  sizes.push({ label: 'Pot', to: clamp(h.bet + pot + toCall) });
  const seen = new Set<number>();
  const unique = sizes.filter((s) => s.to < range.max && !seen.has(s.to) && seen.add(s.to));
  return [...unique, { label: 'All in', to: range.max }];
}

/**
 * The chips a call could win: everything in the middle that the caller can still claim. Usually
 * the whole pot; less when the call is all in for less than other players have put in.
 */
export function winnable(h: Hand, seat: number, call: number): number {
  const reach = h.seats[seat]!.total + call;
  return h.seats.reduce((sum, s, i) => sum + (i === seat ? s.total : Math.min(s.total, reach)), 0);
}

/** "Pot odds: call 120 to win 430. You need to win 22% of the time for the call to pay." */
export function oddsLine(h: Hand, legal: Legal): string | null {
  if (legal.call === null) return null;
  const pot = winnable(h, legal.seat, legal.call);
  const need = pct(potOdds(legal.call, pot));
  return `Pot odds: call ${fmt(legal.call)} to win ${fmt(pot)}. You need to win ${need} of the time for the call to pay.`;
}

/** What a deal is called, by the board's size before and after it. */
const DEALT_NAMES: Record<string, string> = {
  '0-3': 'Flop',
  '3-4': 'Turn',
  '4-5': 'River',
  '3-5': 'Turn and river',
};

/**
 * The cards dealt since the board had `from` cards, in words: "Flop: King of hearts, Eight of
 * hearts, Four of clubs." When betting ends early, several streets come at once. Null if none.
 */
export function dealtText(h: Hand, from: number): string | null {
  const cards = h.board.slice(from);
  if (cards.length === 0) return null;
  const name = DEALT_NAMES[`${from}-${h.board.length}`] ?? 'The board';
  return `${name}: ${cards.map(cardName).join(', ')}.`;
}

/** The board as a screen reader hears it: "King of hearts, …, two cards to come". */
export function boardText(h: Hand): string {
  const toCome = 5 - h.board.length;
  const rest = ['', 'one card to come', 'two cards to come', '', '', 'five cards to come'][toCome];
  return [...h.board.map(cardName), rest].filter(Boolean).join(', ');
}

/** A hand as the summary says it: "a flush, ace high", "two pair, kings and eights". */
function handPhrase(e: Evaluation): string {
  const words = describe(e);
  const lower = words.charAt(0).toLowerCase() + words.slice(1);
  const bare = ['high-card', 'two-pair', 'three-of-a-kind', 'four-of-a-kind'].includes(e.category);
  return bare ? lower : `a ${lower}`;
}

export interface PotSummary {
  /** "Main pot", "Side pot", "Side pot 2". */
  readonly label: string;
  readonly amount: number;
  readonly winners: readonly number[];
  readonly text: string;
}

export interface Summary {
  /** "You win 950", "Mai wins 380", "You win 200 and Dũng wins 80". */
  readonly headline: string;
  /** Each pot someone else paid into, main pot first. Your own uncalled chips aren't a pot. */
  readonly pots: readonly PotSummary[];
  /** "Mai showed a pair of kings." for each hand shown, yours first. */
  readonly shown: readonly string[];
  /** How each opponent played the hand, from its decisions. */
  readonly table: readonly { readonly seat: number; readonly text: string }[];
  /** A note on your biggest call or fold facing a bet, or null if you made none. */
  readonly note: string | null;
}

/** An opponent's main moves: its first bet or raise, and its last decision. */
function played(decisions: readonly Acted[]): string {
  if (decisions.length === 0) return 'Didn’t have to act.';
  const aggressive = decisions.find((d) => ['bet', 'raise', 'all-in'].includes(d.action.kind));
  const last = decisions.at(-1)!;
  const picked = aggressive && aggressive !== last ? [aggressive, last] : [last];
  return picked.map((d) => `${reasonText(d)}.`).join(' ');
}

/** The pots someone else paid into: your own uncalled chips coming back aren't a pot. */
const contestedPots = (result: HandResult) => result.pots.filter((p) => p.contributors.length > 1);

/** What each seat won from pots someone else paid into, or zeros while the hand is in play. */
export function winnings(h: Hand): number[] {
  const won = h.seats.map(() => 0);
  if (!h.result) return won;
  for (const pot of contestedPots(h.result)) {
    pot.winners.forEach((w, k) => (won[w]! += pot.shares[k]!));
  }
  return won;
}

/** The five cards that won the main pot, if it went to a showdown. */
export function winningCards(h: Hand): readonly Card[] {
  const result = h.result;
  const main = result && contestedPots(result)[0];
  if (!result?.showdown || !main) return [];
  return result.shown[main.winners[0]!]?.best ?? [];
}

/** The summary once the hand is over. `decisions` are the opponents' decisions in this hand. */
export function summarise(h: Hand, decisions: readonly Acted[]): Summary {
  const result = h.result;
  if (!result) throw new Error('summarise: the hand is not over');
  const contested = contestedPots(result);
  const collected = winnings(h);
  const order = [YOU, ...collected.keys()].filter((s, i, all) => all.indexOf(s) === i);
  const headline = capitalise(
    list(
      order
        .filter((s) => collected[s]! > 0)
        .map((s) => `${nameOf(s)} ${wins(s)} ${fmt(collected[s]!)}`),
    ),
  );

  const pots = contested.map((pot, i): PotSummary => {
    const label = i === 0 ? 'Main pot' : contested.length > 2 ? `Side pot ${i}` : 'Side pot';
    const who = list(pot.winners.map(nameOf));
    let text: string;
    if (!result.showdown) {
      text = `${who} ${wins(pot.winners[0]!)} without a showdown: everyone else folded.`;
    } else {
      const hand = handPhrase(result.shown[pot.winners[0]!]!);
      text =
        pot.winners.length > 1
          ? `${who} split it, each with ${hand}.`
          : `${who} ${wins(pot.winners[0]!)} with ${hand}.`;
    }
    return { label, amount: pot.amount, winners: pot.winners, text: capitalise(text) };
  });

  const shown = order
    .filter((s) => result.shown[s])
    .map((s) => `${nameOf(s)} ${s === YOU ? 'show' : 'showed'} ${handPhrase(result.shown[s]!)}.`)
    .map(capitalise);

  const table = h.seats
    .map((_, seat) => seat)
    .filter((seat) => seat !== YOU && h.seats[seat]!.status !== 'out')
    .map((seat) => ({ seat, text: played(decisions.filter((d) => d.seat === seat)) }));

  return { headline, pots, shown, table, note: yourNote(h) };
}

const BOARD_AT: Record<Street, number> = { preflop: 0, flop: 3, turn: 4, river: 5, showdown: 5 };
const NOTED_DRAWS = ['flush draw', 'open-ended straight draw'] as const;

interface Faced {
  readonly street: Street;
  readonly move: 'call' | 'fold';
  readonly price: number;
  /** The chips in the middle before the call or fold. */
  readonly pot: number;
}

/** Every call or fold you made facing a bet, with its price and the pot. */
function faced(h: Hand): Faced[] {
  const out: Faced[] = [];
  const startStack = h.seats[YOU]!.stack + h.seats[YOU]!.total;
  let pot = 0;
  let street: Street = 'preflop';
  let bet = 0;
  let mine = 0;
  let myTotal = 0;
  for (const a of h.log) {
    if (a.street !== street) {
      street = a.street;
      bet = 0;
      mine = 0;
    }
    if (a.seat === YOU && (a.move === 'call' || a.move === 'fold')) {
      const price = a.move === 'call' ? a.put : Math.min(bet - mine, startStack - myTotal);
      if (price > 0) out.push({ street, move: a.move, price, pot });
    }
    pot += a.put;
    bet = Math.max(bet, a.to);
    if (a.seat === YOU) {
      mine = a.to;
      myTotal += a.put;
    }
  }
  return out;
}

/**
 * One note on your biggest call or fold facing a bet: the price, and with a flush draw or an
 * open-ended straight draw, the draw's chance of coming in by the river.
 */
export function yourNote(h: Hand): string | null {
  const choices = faced(h);
  if (choices.length === 0) return null;
  const biggest = choices.reduce((a, b) => (b.price >= a.price ? b : a));
  const { street, move, price, pot } = biggest;
  const need = potOdds(price, pot);
  const when = street === 'preflop' ? `${move} before the flop` : `${street} ${move}`;
  let note =
    move === 'call'
      ? `Your ${when}: ${fmt(price)} to win ${fmt(pot)}, so you needed to win ${pct(need)} of the time.`
      : `Your ${when}: calling ${fmt(price)} to win ${fmt(pot)} needed a win ${pct(need)} of the time.`;

  const hole = h.holes[YOU]!;
  const board = h.board.slice(0, BOARD_AT[street]);
  // Only for a flush or open-ended straight draw; then every draw counts, since the outs do.
  const named = draws(hole, board);
  if (named.some((d) => (NOTED_DRAWS as readonly string[]).includes(d))) {
    const chance = drawChance(outs(hole, board), board);
    const comes = named.length > 1 ? 'come' : 'comes';
    const draw = capitalise(list(named.map((d) => `${d === 'flush draw' ? 'a' : 'an'} ${d}`)));
    const paid = chance >= need;
    const verdict =
      move === 'call'
        ? paid
          ? 'so the call paid'
          : 'so the price was more than the draw was worth'
        : paid
          ? 'so a call would have paid'
          : 'so folding was right';
    note += ` ${draw} ${comes} in about ${pct(chance)} of the time by the river, ${verdict}.`;
  }
  return note;
}
