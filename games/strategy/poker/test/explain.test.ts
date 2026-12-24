import { describe, expect, it } from 'vitest';
import {
  boardText,
  dealtText,
  oddsLine,
  quickSizes,
  summarise,
  winnable,
  winningCards,
  winnings,
  yourNote,
} from '../src/logic/explain.ts';
import { legalActions, newHand, type Action, type Hand, type Street } from '../src/logic/hand.ts';
import { actionText, tagText } from '../src/logic/words.ts';
import { cardCode } from '../src/logic/cards.ts';
import type { Acted, Reason } from '../src/logic/ai/decide.ts';
import { allIn, bet, call, check, deckFor, fold, play, raise } from './helpers.ts';

const BLINDS = { small: 10, big: 20 };
const deal = (stacks: number[], button: number, holes: string[], board = 'Kh 9h 4c Jc 3d') =>
  newHand({ stacks, button, blinds: BLINDS, deck: deckFor(holes, board) });

const acted = (seat: number, street: Street, action: Action, reason: Reason): Acted => ({
  seat,
  street: street as Acted['street'],
  action,
  reason,
  strength: 0.5,
  deals: 0,
  adjusted: false,
});

/** The prototype hand (docs/poker-concept.md, Example player journey). */
function prototypeHand(): Hand {
  let h = newHand({
    stacks: [940, 1150, 1320, 760, 830],
    button: 3,
    blinds: BLINDS,
    deck: deckFor(['Ah Qh', '7c 2d', 'Ts 9d', 'Kc 9c', '5s 3d'], 'Kh 8h 4c 2s Jh'),
  });
  h = play(h, [1, fold], [2, raise(60)], [3, call], [4, fold], [0, call]);
  return h;
}

describe('summarise', () => {
  it('tells the prototype hand as the concept does', () => {
    let h = prototypeHand();
    h = play(h, [0, check], [2, bet(120)], [3, call], [0, call]);
    h = play(h, [0, check], [2, check], [3, check], [0, bet(200)], [2, fold], [3, call]);
    const decisions = [
      acted(1, 'preflop', fold, 'weak'),
      acted(2, 'preflop', raise(60), 'pressure'),
      acted(3, 'preflop', call, 'playable'),
      acted(2, 'flop', bet(120), 'pressure'),
      acted(3, 'flop', call, 'pot-odds'),
      acted(2, 'turn', check, 'pot-control'),
      acted(3, 'turn', check, 'pot-control'),
      acted(2, 'river', fold, 'too-expensive'),
      acted(3, 'river', call, 'value'),
    ];
    const s = summarise(h, decisions);
    expect(s.headline).toBe('You win 950');
    expect(winnings(h)).toEqual([950, 0, 0, 0, 0]);
    expect(winningCards(h).map(cardCode)).toEqual(['Ah', 'Kh', 'Qh', 'Jh', '8h']);
    expect(s.pots).toEqual([
      {
        label: 'Main pot',
        amount: 950,
        winners: [0],
        text: 'You win with a flush, ace high.',
      },
    ]);
    expect(s.shown).toEqual(['You show a flush, ace high.', 'Mai showed a pair of kings.']);
    expect(s.table).toEqual([
      { seat: 1, text: 'Folded before the flop with a weak hand.' },
      {
        seat: 2,
        text: 'Raised before the flop to put the table under pressure. Folded on the river because the price was too high for its chances.',
      },
      { seat: 3, text: 'Called on the river with a strong hand.' },
      { seat: 4, text: 'Didn’t have to act.' },
    ]);
    expect(s.note).toBe(
      'Your flop call: 120 to win 430, so you needed to win 22% of the time. A flush draw comes in about 35% of the time by the river, so the call paid.',
    );
  });

  it('says when everyone else folded, and notes the price of your fold', () => {
    let h = deal([1000, 1000, 1000, 1000, 1000], 0, ['7c 2d', '8c 3d', 'As Ah', 'Ks Kd', 'Qs Qd']);
    h = play(h, [3, fold], [4, fold], [0, fold], [1, fold]);
    const s = summarise(h, []);
    expect(s.headline).toBe('Dũng wins 30');
    expect(winningCards(h)).toEqual([]);
    expect(s.pots).toHaveLength(1);
    expect(s.pots[0]!.text).toBe('Dũng wins without a showdown: everyone else folded.');
    expect(s.shown).toEqual([]);
    expect(s.note).toBe(
      'Your fold before the flop: calling 20 to win 30 needed a win 40% of the time.',
    );
  });

  it('wins nothing while the hand is in play', () => {
    const h = prototypeHand();
    expect(winnings(h)).toEqual([0, 0, 0, 0, 0]);
    expect(winningCards(h)).toEqual([]);
  });

  it('splits a pot, and names each winner', () => {
    let h = deal([1000, 1000], 0, ['2c 3d', '4c 5d'], 'Ah Kh Qh Jh Th');
    h = play(h, [0, call], [1, check], [1, check], [0, check], [1, check], [0, check]);
    h = play(h, [1, check], [0, check]);
    const s = summarise(h, []);
    expect(s.headline).toBe('You win 20 and Hà wins 20');
    expect(s.pots[0]!.text).toBe('You and Hà split it, each with a royal flush.');
    // Completing the small blind is a call facing a bet, too.
    expect(s.note).toBe(
      'Your call before the flop: 10 to win 30, so you needed to win 25% of the time.',
    );
    h = deal([1000, 1000], 0, ['2c 3d', '4c 5d']);
    h = play(h, [0, raise(60)], [1, fold]);
    expect(summarise(h, []).note).toBeNull();
  });

  it('labels a main pot and its side pots, and leaves out uncalled chips', () => {
    let h = deal(
      [100, 200, 300, 1000, 1000],
      4,
      ['As Ah', 'Ks Kh', 'Qs Qh', 'Js Jh', '2c 7d'],
      '3c 8d 9h 4s 6c',
    );
    // Button 4: seat 0 posts 10, seat 1 posts 20, seat 2 acts first.
    h = play(h, [2, allIn], [3, allIn], [4, fold], [0, allIn], [1, allIn]);
    const s = summarise(h, []);
    expect(s.pots.map((p) => [p.label, p.amount])).toEqual([
      ['Main pot', 400],
      ['Side pot 1', 300],
      ['Side pot 2', 200],
    ]);
    expect(s.pots.map((p) => p.text)).toEqual([
      'You win with a pair of aces.',
      'Hà wins with a pair of kings.',
      'Dũng wins with a pair of queens.',
    ]);
    expect(s.headline).toBe('You win 400, Hà wins 300 and Dũng wins 200');
    expect(() => summarise(deal([1000, 1000], 0, ['2c 3d', '4c 5d']), [])).toThrow(/not over/);
  });
});

describe('yourNote with a draw', () => {
  // You on the button (small blind) with a flush draw and an inside straight draw on the flop:
  // nine hearts and three more threes, 12 outs.
  const flop = () => {
    const h = deal([1000, 1000], 0, ['Ah 5h', '7c Td'], 'Kh 4h 2c 3d Jc');
    return play(h, [0, call], [1, check]);
  };

  it('says folding was right when the price was more than the draw', () => {
    const h = play(flop(), [1, bet(300)], [0, fold]);
    expect(yourNote(h)).toBe(
      'Your flop fold: calling 300 to win 340 needed a win 47% of the time. A flush draw and an inside straight draw come in about 45% of the time by the river, so folding was right.',
    );
  });

  it('says a call would have paid when the price was less', () => {
    const h = play(flop(), [1, bet(20)], [0, fold]);
    expect(yourNote(h)).toMatch(
      /to win 60 needed a win 25% of the time\. .* so a call would have paid\.$/,
    );
  });

  it('says when a call cost more than the draw was worth', () => {
    const h = play(flop(), [1, bet(300)], [0, call]);
    expect(yourNote(h)).toMatch(
      /^Your flop call: 300 to win 340, .* so the price was more than the draw was worth\.$/,
    );
  });

  it('names only flush and open-ended draws, and nothing on the river', () => {
    let h = deal([1000, 1000], 0, ['9c 8d', '2h 2s'], 'Kh 7h 5c Ac Qd');
    h = play(h, [0, call], [1, check], [1, bet(40)], [0, call]);
    expect(yourNote(h)).toBe('Your flop call: 40 to win 80, so you needed to win 33% of the time.');
    h = play(h, [1, check], [0, check], [1, bet(400)], [0, call]);
    expect(yourNote(h)).toBe(
      'Your river call: 400 to win 520, so you needed to win 43% of the time.',
    );
  });
});

describe('quickSizes', () => {
  const five = (stacks = [1000, 1000, 1000, 1000, 1000]) =>
    deal(stacks, 0, ['2c 3d', '4c 5d', '6c 7d', '8c 9d', 'Tc Jd']);
  const sizes = (h: Hand) => quickSizes(h, legalActions(h)!).map((q) => `${q.label} ${q.to}`);

  it('counts in big blinds before anyone raises, and in the bet once someone has', () => {
    const h = five();
    expect(sizes(h)).toEqual(['2x 40', '2.5x 50', '3x 60', 'Pot 70', 'All in 1000']);
    expect(sizes(play(h, [3, raise(60)]))).toEqual([
      '2x 120',
      '2.5x 150',
      '3x 180',
      'Pot 210',
      'All in 1000',
    ]);
  });

  it('counts in shares of the pot after the flop with no bet', () => {
    const h = play(five(), [3, call], [4, call], [0, call], [1, call], [2, check]);
    expect(sizes(h)).toEqual(['½ pot 50', '¾ pot 75', 'Pot 100', 'All in 980']);
  });

  it('keeps every size between the least raise and all in, each once', () => {
    expect(sizes(five([1000, 1000, 1000, 50, 1000]))).toEqual(['2x 40', 'All in 50']);
  });

  it('offers none when no raise is possible', () => {
    let h = newHand({
      stacks: [1000, 100, 1000],
      button: 0,
      blinds: BLINDS,
      deck: deckFor(['2c 3d', '4c 5d', '6c 7d']),
    });
    h = play(h, [0, fold], [1, allIn]);
    expect(quickSizes(h, legalActions(h)!)).toEqual([]);
  });
});

describe('the pot odds line', () => {
  it('gives the price and the share of wins it needs', () => {
    let h = prototypeHand();
    h = play(h, [0, check], [2, bet(120)], [3, call]);
    expect(oddsLine(h, legalActions(h)!)).toBe(
      'Pot odds: call 120 to win 430. You need to win 22% of the time for the call to pay.',
    );
    h = play(h, [0, call]);
    expect(oddsLine(h, legalActions(h)!)).toBeNull();
  });

  it('counts only what a short call can win', () => {
    let h = deal([1000, 1000, 1000, 50, 1000], 0, ['2c 3d', '4c 5d', '6c 7d', '8c 9d', 'Tc Jd']);
    h = play(h, [3, call], [4, raise(300)], [0, call], [1, fold], [2, fold]);
    expect(h.toAct).toBe(3);
    // Seat 3 has 30 left: all in for 50, it can win 50 from each caller, its own 20 and the
    // blinds. The small blind's 10 is dead money; the big blind folded its 20.
    expect(winnable(h, 3, 30)).toBe(20 + 50 + 50 + 10 + 20);
  });
});

describe('the board and the table in words', () => {
  it('reads the board, and the cards each deal adds', () => {
    let h = prototypeHand();
    const fresh = newHand({
      stacks: [100, 100],
      button: 0,
      blinds: BLINDS,
      deck: deckFor(['2c 3d', '4c 5d']),
    });
    expect(boardText(fresh)).toBe('five cards to come');
    expect(dealtText(fresh, 0)).toBeNull();
    expect(dealtText(h, 0)).toBe('Flop: King of hearts, Eight of hearts, Four of clubs.');
    expect(boardText(h)).toBe('King of hearts, Eight of hearts, Four of clubs, two cards to come');
    h = play(h, [0, check], [2, check], [3, check]);
    expect(dealtText(h, 3)).toBe('Turn: Two of spades.');
    expect(boardText(h)).toMatch(/Two of spades, one card to come$/);
    h = play(h, [0, check], [2, check], [3, check]);
    expect(dealtText(h, 4)).toBe('River: Jack of hearts.');
    expect(boardText(h)).toMatch(/Jack of hearts$/);
  });

  it('names the streets dealt at once when betting ends early', () => {
    const allInFlop = play(prototypeHand(), [0, allIn], [2, call], [3, call]);
    expect(dealtText(allInFlop, 3)).toBe('Turn and river: Two of spades, Jack of hearts.');
    let h = deal([1000, 1000], 0, ['2c 3d', '4c 5d']);
    h = play(h, [0, allIn], [1, call]);
    expect(dealtText(h, 0)).toBe(
      'The board: King of hearts, Nine of hearts, Four of clubs, Jack of clubs, Three of diamonds.',
    );
  });

  it('tags each seat with its last action', () => {
    const h = prototypeHand();
    expect(h.log.map(tagText)).toEqual([
      'Posted 10',
      'Posted 20',
      'Folded',
      'Raised to 60',
      'Called 60',
      'Folded',
      'Called 40',
    ]);
    expect(tagText({ seat: 2, street: 'flop', move: 'bet', put: 380, to: 380, allIn: true })).toBe(
      'Bet 380, all in',
    );
    expect(tagText({ seat: 2, street: 'flop', move: 'check', put: 0, to: 0, allIn: false })).toBe(
      'Checked',
    );
    expect(actionText(h.log[3]!)).toBe('Dũng raises to 60');
  });
});
