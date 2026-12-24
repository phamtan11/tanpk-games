import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { legalActions, newHand, type Action, type Hand } from '../src/logic/hand.ts';
import { STYLES } from '../src/logic/players.ts';
import {
  act,
  decide,
  isLegal,
  legalise,
  type Decision,
  type Profile,
} from '../src/logic/ai/decide.ts';
import { observe } from '../src/logic/ai/observe.ts';
import { reasonText } from '../src/logic/ai/reasons.ts';
import { playOut, preflopPlay } from '../src/logic/ai/table.ts';
import { allIn, bet, call, check, deckFor, fold, play, raise, SLOW } from './helpers.ts';

const BLINDS = { small: 10, big: 20 };
const frozen = () => 0;
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

/** Five seats, button 0: seat 3 acts first before the flop. */
const five = (holes: string[], board = 'Kh 9h 4c Jc 3d', stacks = [1000, 1000, 1000, 1000, 1000]) =>
  newHand({ stacks, button: 0, blinds: BLINDS, deck: deckFor(holes, board) });

/** Heads-up after the flop: seat 1 bets, and seat 0 must answer. */
function facingFlopBet(mine: string, theirs: string, board: string, to: number): Hand {
  const h = newHand({
    stacks: [1000, 1000],
    button: 0,
    blinds: BLINDS,
    deck: deckFor([mine, theirs], board),
  });
  return play(h, [0, call], [1, check], [1, bet(to)]);
}

const decisions = (h: Hand, profile: Profile, options = {}) =>
  SEEDS.map((seed) => decide(observe(h), profile, createRng(seed), { clock: frozen, ...options }));
const kinds = (ds: readonly Decision[]) => new Set(ds.map((d) => d.action.kind));

describe('decide before the flop', () => {
  const holes = (third: string) => ['Qc Qd', '8c 8d', 'Ts 9s', third, '5c 5d'];

  it('raises aces with a strong hand as its reason, at Normal and Hard, in every style', () => {
    const h = five(holes('As Ah'));
    for (const style of STYLES) {
      for (const difficulty of ['normal', 'hard'] as const) {
        for (const d of decisions(h, { style, difficulty })) {
          expect(['raise', 'all-in']).toContain(d.action.kind);
          expect(d.reason).toBe('value');
          expect(d.street).toBe('preflop');
          expect(d.strength).toBeGreaterThan(0.99);
          expect(d.deals).toBe(0);
        }
      }
    }
  });

  it('folds seven-two from early position', () => {
    const h = five(holes('7s 2d'));
    for (const style of STYLES) {
      for (const d of decisions(h, { style, difficulty: 'normal' })) {
        expect(d.action).toEqual(fold);
        expect(d.reason).toBe('weak');
      }
    }
  });

  it('takes the free look from the big blind with a weak hand', () => {
    let h = five(['Qc Qd', '8c 8d', '7s 2d', 'As Ah', '5c 5d']);
    h = play(h, [3, call], [4, call], [0, call], [1, call]);
    expect(h.toAct).toBe(2);
    for (const d of decisions(h, { style: 'conservative', difficulty: 'normal' })) {
      expect(d.action).toEqual(check);
      expect(d.reason).toBe('free');
    }
  });

  it('sometimes steals the blinds from late position, but never at Easy on purpose', () => {
    let h = five(['Qc Qd', '8c 8d', '7s 2d', '6s 3d', '9h 4c']);
    h = play(h, [3, fold]);
    expect(h.toAct).toBe(4);
    const steals = (difficulty: 'easy' | 'normal') =>
      Array.from({ length: 300 }, (_, i) =>
        decide(observe(h), { style: 'aggressive', difficulty }, createRng(i + 1), {
          clock: frozen,
        }),
      ).filter((d) => d.reason === 'steal').length;
    expect(steals('normal')).toBeGreaterThan(0);
    expect(steals('easy')).toBe(0);
  });

  it('goes all in rather than raise when short, and calls an all-in only with a strong hand', () => {
    const short = five(holes('Ks Kc'), 'Kh 9h 4c Jc 3d', [1000, 1000, 1000, 200, 1000]);
    for (const d of decisions(short, { style: 'strategic', difficulty: 'normal' })) {
      expect(d.action).toEqual(allIn);
    }
    let h = five(['Qc Qd', '8c 8d', 'Jh 4d', 'Ts 9s', '5c 5d']);
    h = play(h, [3, fold], [4, fold], [0, allIn], [1, fold]);
    expect(h.toAct).toBe(2);
    for (const d of decisions(h, { style: 'casual', difficulty: 'normal' })) {
      expect(d.action).toEqual(fold);
      expect(d.reason).toBe('too-expensive');
    }
  });
});

describe('Hard sizing', () => {
  it('never bets more than its opponent could call', () => {
    const h = newHand({
      stacks: [3000, 100],
      button: 0,
      blinds: BLINDS,
      deck: deckFor(['As Ah', '7c 2d']),
    });
    for (const d of decisions(h, { style: 'strategic', difficulty: 'hard' })) {
      expect(d.action.kind).toBe('raise');
      expect('to' in d.action && d.action.to).toBeLessThanOrEqual(100);
    }
  });
});

describe('decide after the flop', { timeout: SLOW }, () => {
  it('never folds the nuts', () => {
    const h = facingFlopBet('Ah Kh', '7c 2d', 'Qh Jh Th 3c 4d', 40);
    for (const style of STYLES) {
      for (const difficulty of ['normal', 'hard'] as const) {
        const ds = decisions(h, { style, difficulty });
        expect(kinds(ds).has('fold')).toBe(false);
        for (const d of ds) expect(d.strength).toBe(1);
      }
    }
  });

  it('folds nothing to a pot-sized bet, unless it bluffs', () => {
    const h = facingFlopBet('7c 2d', 'As Ad', 'Kh 9h 4c Jc 3d', 40);
    for (const style of STYLES) {
      const ds = decisions(h, { style, difficulty: 'normal' });
      expect(kinds(ds).has('call')).toBe(false);
      expect(ds.filter((d) => d.action.kind === 'fold').length).toBeGreaterThan(SEEDS.length * 0.8);
      for (const d of ds) expect(d.deals).toBe(300);
    }
  });

  it('bets a strong hand when checked to, and judges Easy by the made hand alone', () => {
    let h = newHand({
      stacks: [1000, 1000],
      button: 0,
      blinds: BLINDS,
      deck: deckFor(['Kc Kd', '7c 2d'], 'Kh 9h 4c Jc 3d'),
    });
    h = play(h, [0, call], [1, check], [1, check]);
    const normal = decisions(h, { style: 'aggressive', difficulty: 'normal' });
    expect(
      normal.filter((d) => d.action.kind === 'bet' || d.action.kind === 'all-in').length,
    ).toBeGreaterThan(20);
    const easy = decisions(h, { style: 'aggressive', difficulty: 'easy' });
    for (const d of easy) {
      expect(d.deals).toBe(0);
      expect(d.strength).toBe(0.82);
    }
  });

  it('at Hard, calls a player read as a bluffer more often than one read as careful', () => {
    const maniac = { aggressive: [0, 60], passive: [0, 5] };
    const rock = { aggressive: [0, 2], passive: [0, 60] };
    let againstManiac = 0;
    let againstRock = 0;
    for (const mine of ['Qc 5d', 'Js 6d', '6c 5c', 'Ac 3s', '4s 5s']) {
      const h = facingFlopBet(mine, 'As Ad', 'Kh 9h 4c Jc 3d', 40);
      const profile = { style: 'strategic', difficulty: 'hard' } as const;
      const calls = (reads: typeof rock) =>
        decisions(h, profile, { reads }).filter((d) => d.action.kind === 'call').length;
      const m = calls(maniac);
      const r = calls(rock);
      expect(m).toBeGreaterThanOrEqual(r);
      againstManiac += m;
      againstRock += r;
    }
    expect(againstManiac).toBeGreaterThan(againstRock);
  });
});

describe('isLegal and legalise', () => {
  const opening = five(['Qc Qd', '8c 8d', 'Ts 9s', 'As Ah', '5c 5d']);
  const legal = legalActions(opening)!;

  it('agrees with the engine', () => {
    expect(isLegal(legal, fold)).toBe(true);
    expect(isLegal(legal, check)).toBe(false);
    expect(isLegal(legal, call)).toBe(true);
    expect(isLegal(legal, raise(40))).toBe(true);
    expect(isLegal(legal, raise(39))).toBe(false);
    expect(isLegal(legal, raise(40.5))).toBe(false);
    expect(isLegal(legal, raise(1001))).toBe(false);
    expect(isLegal(legal, bet(40))).toBe(false);
    expect(isLegal(legal, allIn)).toBe(true);
  });

  it('keeps a legal action as it is', () => {
    expect(legalise(legal, raise(60))).toEqual({ action: raise(60), adjusted: false });
  });

  it('turns an illegal action into the nearest legal one, and says so', () => {
    expect(legalise(legal, raise(39))).toEqual({ action: raise(40), adjusted: true });
    expect(legalise(legal, raise(5000))).toEqual({ action: raise(1000), adjusted: true });
    expect(legalise(legal, bet(100))).toEqual({ action: raise(100), adjusted: true });
    expect(legalise(legal, check)).toEqual({ action: fold, adjusted: true });

    let h = play(opening, [3, call], [4, call], [0, call], [1, call], [2, check]);
    const free = legalActions(h)!;
    expect(legalise(free, fold)).toEqual({ action: check, adjusted: true });
    expect(legalise(free, call)).toEqual({ action: check, adjusted: true });
    expect(legalise(free, raise(100))).toEqual({ action: bet(100), adjusted: true });

    // Everyone else is all in or out: no raise, so an all-in becomes a call.
    h = newHand({
      stacks: [1000, 100, 1000],
      button: 0,
      blinds: BLINDS,
      deck: deckFor(['2c 3d', '4c 5d', '6c 7d']),
    });
    h = play(h, [0, fold], [1, allIn]);
    const capped = legalActions(h)!;
    expect(capped.allIn).toBeNull();
    expect(legalise(capped, allIn)).toEqual({ action: call, adjusted: true });
  });

  it('is never needed by act', () => {
    let h = five(['Qc Qd', '8c 8d', 'Ts 9s', 'As Ah', '5c 5d']);
    const rng = createRng(9);
    while (h.toAct !== null && h.street === 'preflop') {
      const seat = h.toAct;
      const d = act(h, { style: 'casual', difficulty: 'normal' }, rng, { clock: frozen });
      expect(d.seat).toBe(seat);
      expect(d.adjusted).toBe(false);
      h = play(h, [seat, d.action as Action]);
    }
  });
});

describe('reasonText', () => {
  it('says what the opponent did and why, without naming a card', () => {
    expect(reasonText({ action: raise(60), reason: 'pressure', street: 'preflop' })).toBe(
      'Raised before the flop to put the table under pressure',
    );
    expect(reasonText({ action: allIn, reason: 'value', street: 'river' })).toBe(
      'Went all in on the river with a strong hand',
    );
    expect(reasonText({ action: call, reason: 'pot-odds', street: 'turn' })).toBe(
      'Called on the turn because the price was right for its chances',
    );
    expect(reasonText({ action: bet(40), reason: 'semi-bluff', street: 'flop' })).toBe(
      'Bet on the flop with a draw, to win now or improve later',
    );
    expect(reasonText({ action: check, reason: 'free', street: 'preflop' })).toBe(
      'Checked before the flop to see the flop for free',
    );
  });
});

describe('playOut and preflopPlay', () => {
  const profiles = STYLES.map((style) => ({ style, difficulty: 'normal' as const }));
  const table = [profiles[3]!, ...profiles];

  it('plays a hand to the end, timing each decision', () => {
    const h = five(['Qc Qd', '8c 8d', 'Ts 9s', 'As Ah', '5c 5d']);
    let timed = 0;
    const out = playOut(h, table, createRng(1), { clock: frozen, timed: () => timed++ });
    expect(out.hand.result).not.toBeNull();
    expect(out.decisions.length).toBe(timed);
    expect(out.decisions.every((d) => !d.adjusted)).toBe(true);
  });

  it('can stop at the flop', () => {
    const h = five(['Qc Qd', '8c 8d', 'Ts 9s', 'As Ah', '5c 5d']);
    const out = playOut(h, table, createRng(2), { preflopOnly: true });
    expect(out.hand.street === 'preflop' && out.hand.toAct !== null).toBe(false);
  });

  it('counts voluntary chips and raises before the flop, but not blinds', () => {
    let h = five(
      ['Qc Qd', '8c 8d', 'Ts 9s', 'As Ah', '5c 5d'],
      'Kh 9h 4c Jc 3d',
      [1000, 1000, 1000, 1000, 0],
    );
    h = play(h, [3, raise(60)], [0, call], [1, fold], [2, call]);
    expect(preflopPlay(h)).toEqual([
      { dealt: true, voluntary: true, raised: false },
      { dealt: true, voluntary: false, raised: false },
      { dealt: true, voluntary: true, raised: false },
      { dealt: true, voluntary: true, raised: true },
      { dealt: false, voluntary: false, raised: false },
    ]);
  });
});
