import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { apply, legalActions, type Action, type Hand } from '../src/logic/hand.ts';
import { OPPONENTS, SEATS, YOU } from '../src/logic/players.ts';
import {
  BUY_IN,
  afterHand,
  canTopUp,
  deal,
  newSession,
  sessionResult,
  topUp,
  type Session,
} from '../src/logic/session.ts';
import { emptyStats, outcome, recordHand, recordSession, winRate } from '../src/logic/stats.ts';

/** Plays a hand to the end: everyone calls or checks, except `folder` who folds when it can. */
function playOut(hand: Hand, folder = -1): Hand {
  let h = hand;
  while (!h.result) {
    const legal = legalActions(h)!;
    const action =
      legal.seat === folder && legal.fold
        ? ({ kind: 'fold' } as const)
        : legal.check
          ? ({ kind: 'check' } as const)
          : ({ kind: 'call' } as const);
    const out = apply(h, legal.seat, action);
    if (!out.ok) throw new Error(out.error.message);
    h = out.hand;
  }
  return h;
}

describe('the seats', () => {
  it('seat you and the four opponents, each with a style and a shape', () => {
    expect(SEATS.map((s) => s.name)).toEqual(['You', 'Hà', 'Dũng', 'Mai', 'Quân']);
    expect(SEATS[YOU]!.id).toBe('you');
    expect(new Set(OPPONENTS.map((o) => o.style)).size).toBe(4);
    expect(new Set(OPPONENTS.map((o) => o.shape)).size).toBe(4);
  });
});

describe('a session', () => {
  it('starts everyone on 1,000, with no hand dealt', () => {
    const s = newSession('2026-12-24');
    expect(s).toEqual({
      started: '2026-12-24',
      hands: 0,
      button: -1,
      stacks: [1000, 1000, 1000, 1000, 1000],
      bought: 1000,
    });
    expect(sessionResult(s)).toBe(0);
    expect(canTopUp(s)).toBe(false);
  });

  it('draws the first button, then moves it one seat clockwise each hand', () => {
    const rng = createRng(5);
    let session: Session = newSession('2026-12-24');
    const buttons: number[] = [];
    for (let i = 0; i < 6; i++) {
      const dealt = deal(session, rng);
      buttons.push(dealt.session.button);
      session = afterHand(dealt.session, playOut(dealt.hand));
    }
    for (let i = 1; i < 6; i++) expect(buttons[i]).toBe((buttons[i - 1]! + 1) % 5);
    expect(session.hands).toBe(6);
    expect(session.stacks.reduce((a, b) => a + b, 0)).toBe(5000);
  });

  it('buys an opponent back in for 1,000 when they run out', () => {
    const session = { ...newSession('2026-12-24'), stacks: [1000, 0, 2500, 1000, 500] };
    const dealt = deal(session, createRng(1));
    expect(dealt.rebuys).toEqual([1]);
    expect(dealt.session.stacks[1]).toBe(BUY_IN);
    expect(dealt.session.bought).toBe(1000);
  });

  it("won't deal you in without chips, until you top up", () => {
    const broke: Session = { ...newSession('2026-12-24'), stacks: [0, 2000, 1000, 1000, 1000] };
    expect(() => deal(broke, createRng(1))).toThrow(RangeError);
    expect(canTopUp(broke)).toBe(true);
    const topped = topUp(broke);
    expect(topped.stacks[YOU]).toBe(1000);
    expect(topped.bought).toBe(2000);
    expect(sessionResult(topped)).toBe(-1000);
    expect(deal(topped, createRng(1)).hand.toAct).not.toBeNull();
  });

  it('tops up only below 1,000, counting only the chips added', () => {
    const short = { ...newSession('2026-12-24'), stacks: [640, 1000, 1000, 1000, 1360] };
    expect(topUp(short)).toMatchObject({ stacks: [1000, 1000, 1000, 1000, 1360], bought: 1360 });
    const rich = { ...short, stacks: [1500, 1000, 1000, 1000, 500] };
    expect(topUp(rich)).toBe(rich);
  });

  it('only takes the stacks of a hand that is over', () => {
    const dealt = deal(newSession('2026-12-24'), createRng(3));
    expect(() => afterHand(dealt.session, dealt.hand)).toThrow();
  });
});

describe('stats', () => {
  it('counts a hand you won, with the pot', () => {
    const dealt = deal(newSession('2026-12-24'), createRng(9));
    // You bet or raise the least you can; everyone else folds to it.
    let h = dealt.hand;
    while (!h.result) {
      const legal = legalActions(h)!;
      let action: Action;
      if (legal.seat === YOU) {
        const more = legal.bet ?? legal.raise;
        action = more ? { kind: legal.bet ? 'bet' : 'raise', to: more.min } : { kind: 'call' };
      } else {
        action = legal.fold ? { kind: 'fold' } : { kind: 'check' };
      }
      const out = apply(h, legal.seat, action);
      if (!out.ok) throw new Error(out.error.message);
      h = out.hand;
    }
    const o = outcome(h);
    expect(o.won).toBe(true);
    const stats = recordHand(emptyStats(), o);
    expect(stats).toMatchObject({ played: 1, won: 1, lost: 0, net: o.collected - o.put });
    expect(stats.biggestPot).toBe(o.collected);
    expect(winRate(stats)).toBe(1);
  });

  it("doesn't count your own chips coming back as a win", () => {
    const stats = recordHand(emptyStats(), { put: 100, collected: 40, won: false });
    expect(stats).toMatchObject({ played: 1, won: 0, lost: 1, net: -60, biggestPot: 0 });
    const free = recordHand(stats, { put: 0, collected: 0, won: false });
    expect(free).toMatchObject({ played: 2, won: 0, lost: 1 });
    expect(winRate(free)).toBe(0);
    expect(winRate(emptyStats())).toBe(0);
  });

  it('keeps the latest 20 sessions, newest first', () => {
    let stats = emptyStats();
    for (let i = 1; i <= 25; i++) {
      stats = recordSession(stats, {
        day: '2026-12-24',
        difficulty: 'normal',
        hands: i,
        result: i,
      });
    }
    expect(stats.history).toHaveLength(20);
    expect(stats.history[0]!.hands).toBe(25);
    expect(stats.history[19]!.hands).toBe(6);
  });

  it('only reads the outcome of a hand that is over', () => {
    const dealt = deal(newSession('2026-12-24'), createRng(3));
    expect(() => outcome(dealt.hand)).toThrow();
  });
});
