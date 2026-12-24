import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { newHand } from '../src/logic/hand.ts';
import {
  emptySave,
  parseSave,
  report,
  resume,
  withAction,
  withDealt,
  withDifficulty,
  withHandOver,
  withHowToSeen,
  withLeave,
  withNewSession,
  withSpeed,
  withStatsReset,
  withTopUp,
  type SaveData,
} from '../src/logic/save.ts';
import { deal, newSession, type Session } from '../src/logic/session.ts';
import { actionText } from '../src/logic/words.ts';
import { allIn, bet, call, check, deckFor, fold, play, raise } from './helpers.ts';

const DAY = '2026-12-24';
/** Saves go through JSON, as in localStorage. */
const roundTrip = (save: SaveData) => parseSave(JSON.parse(JSON.stringify(save)));

/** The prototype hand, dealt from a session: Mai on the button, you in the big blind. */
function prototypeHand() {
  const session: Session = {
    ...newSession(DAY),
    hands: 13,
    button: 2,
    stacks: [940, 1150, 1320, 760, 830],
    bought: 1000,
  };
  const hand = newHand({
    stacks: session.stacks,
    button: 3,
    blinds: { small: 10, big: 20 },
    deck: deckFor(['Ah Qh', '7c 2d', 'Ts 9d', 'Kc 9c', '5s 3d'], 'Kh 8h 4c 2s Jh'),
  });
  return { session: { ...session, hands: 14, button: 3 }, hand, rebuys: [] };
}

describe('saving a session', () => {
  it('starts with no session, normal difficulty and How to play not yet seen', () => {
    expect(emptySave()).toEqual({
      stats: { played: 0, won: 0, lost: 0, net: 0, biggestPot: 0, history: [] },
      difficulty: 'normal',
      speed: 'normal',
      howToSeen: false,
    });
    expect(report(emptySave())).toBeUndefined();
  });

  it('saves only the public record during a hand, never a card', () => {
    const dealt = prototypeHand();
    let save = withDealt(withNewSession(emptySave(), DAY), dealt);
    let hand = play(dealt.hand, [1, fold], [2, raise(60)], [3, call]);
    save = withAction(save, hand);
    expect(save.inHand).toEqual({
      hand: 14,
      button: 3,
      totals: [20, 0, 60, 60, 10],
      folded: [false, true, false, false, false],
    });
    const text = JSON.stringify(save);
    expect(text).not.toMatch(/rank|suit|deck|hole|seed/);
    expect(roundTrip(save)).toEqual(save);

    hand = play(hand, [4, fold], [0, call], [0, check], [2, bet(120)], [3, call], [0, call]);
    hand = play(hand, [0, check], [2, check], [3, check], [0, bet(200)], [2, fold], [3, call]);
    save = withAction(save, hand);
    expect(save.inHand).toBeUndefined();
    expect(save.session!.stacks).toEqual([1510, 1150, 1140, 380, 820]);
    expect(save.stats).toMatchObject({ played: 1, won: 1, lost: 0, net: 570, biggestPot: 950 });
    expect(report(save)).toEqual({ completed: false, summary: 'Hand 14, 1,510 chips' });
  });

  it('finishes a hand that was over as soon as it was dealt', () => {
    const session: Session = { ...newSession(DAY), stacks: [10, 20, 0, 0, 0] };
    const hand = newHand({
      stacks: session.stacks,
      button: 0,
      blinds: { small: 10, big: 20 },
      deck: deckFor([]),
    });
    const save = withDealt(
      { ...emptySave(), session },
      { session: { ...session, hands: 1, button: 0 }, hand, rebuys: [] },
    );
    expect(save.inHand).toBeUndefined();
    expect(save.session!.stacks.reduce((a, b) => a + b, 0)).toBe(30);
    expect(save.stats.played).toBe(1);
  });

  it('needs a session to record a hand in', () => {
    const { hand } = prototypeHand();
    const over = play(hand, [1, fold], [2, fold], [3, fold], [4, fold]);
    expect(() => withHandOver(emptySave(), over)).toThrow();
    expect(() => withAction(emptySave(), hand)).toThrow();
  });
});

describe('reloading in the middle of a hand', () => {
  function midHand() {
    const dealt = prototypeHand();
    const save = withDealt(withNewSession(emptySave(), DAY), dealt);
    const hand = play(dealt.hand, [1, fold], [2, raise(60)], [3, call], [4, fold], [0, call]);
    return roundTrip(withAction(save, play(hand, [0, check], [2, bet(120)], [3, call])));
  }

  it('counts as a fold: your chips go to the opponents still in, theirs come back', () => {
    const { save, forfeited } = resume(midHand());
    expect(forfeited).toBe(60);
    // Dũng and Mai are still in: 30 each. Quân's small blind comes back to him.
    expect(save.session!.stacks).toEqual([880, 1150, 1350, 790, 830]);
    expect(save.inHand).toBeUndefined();
    expect(save.stats).toMatchObject({ played: 1, won: 0, lost: 1, net: -60 });
    expect(save.session!.stacks.reduce((a, b) => a + b, 0)).toBe(5000);
  });

  it('gives odd chips in seat order from left of the button', () => {
    const save = midHand();
    const odd = { ...save, inHand: { ...save.inHand!, totals: [25, 0, 60, 60, 10] } };
    // Button on seat 3: the order from its left is 4, 0, 1, 2, 3, so Dũng (2) gets the odd chip
    // before Mai (3).
    expect(resume(odd).save.session!.stacks).toEqual([915, 1150, 1333, 772, 830]);
  });

  it('shares among every opponent if none is still in', () => {
    const save = midHand();
    const odd = { ...save, inHand: { ...save.inHand!, folded: [false, true, true, true, true] } };
    expect(resume(odd).save.session!.stacks).toEqual([880, 1165, 1335, 775, 845]);
  });

  it('changes nothing when no hand was in play', () => {
    const save = withNewSession(emptySave(), DAY);
    expect(resume(save)).toEqual({ save, forfeited: null });
  });
});

describe('sessions, settings and the shelf', () => {
  it('records a session in the history when you leave, if a hand was played', () => {
    const dealt = prototypeHand();
    const save = withDealt(withNewSession(emptySave(), DAY), dealt);
    const hand = play(dealt.hand, [1, fold], [2, fold], [3, fold], [4, fold]);
    const left = withLeave(withAction(save, hand));
    expect(left.session).toBeUndefined();
    expect(left.stats.history).toEqual([
      { day: DAY, difficulty: 'normal', hands: 14, result: -50 },
    ]);
    expect(report(left)).toEqual({ completed: true, summary: '−50 chips over 14 hands' });
    expect(withLeave(left)).toBe(left);
  });

  it("doesn't record a session with no hands, and settles a hand in play first", () => {
    expect(withLeave(withNewSession(emptySave(), DAY)).stats.history).toEqual([]);
    const dealt = prototypeHand();
    const midway = withAction(
      withDealt(withNewSession(emptySave(), DAY), dealt),
      play(dealt.hand, [1, fold]),
    );
    const left = withNewSession(midway, '2026-12-25');
    expect(left.stats).toMatchObject({ played: 1, lost: 1, net: -20 });
    expect(left.stats.history[0]).toMatchObject({ hands: 14, result: -80 });
    expect(left.session).toMatchObject({ started: '2026-12-25', hands: 0 });
    expect(report(left)).toEqual({ completed: false, summary: 'New session, 1,000 chips' });
  });

  it('reports an even session, a win and a single hand in words', () => {
    const at = (result: number, hands: number): SaveData => ({
      ...emptySave(),
      stats: { ...emptySave().stats, history: [{ day: DAY, difficulty: 'hard', hands, result }] },
    });
    expect(report(at(0, 1))!.summary).toBe('0 chips over 1 hand');
    expect(report(at(1510, 34))!.summary).toBe('+1,510 chips over 34 hands');
  });

  it('tops up, sets difficulty and speed, marks How to play seen, and resets the stats', () => {
    let save = withNewSession(emptySave(), DAY);
    save = { ...save, session: { ...save.session!, stacks: [400, 1000, 1000, 1000, 1600] } };
    expect(withTopUp(save).session).toMatchObject({
      stacks: [1000, 1000, 1000, 1000, 1600],
      bought: 1600,
    });
    expect(withTopUp(emptySave())).toEqual(emptySave());
    save = withHowToSeen(withSpeed(withDifficulty(save, 'hard'), 'fast'));
    expect(save).toMatchObject({ difficulty: 'hard', speed: 'fast', howToSeen: true });
    const played = { ...save, stats: { ...save.stats, played: 4, won: 1 } };
    expect(withStatsReset(played).stats).toEqual(emptySave().stats);
    expect(withStatsReset(played).session).toEqual(save.session);
  });
});

describe('reading saved data', () => {
  it('reads a full save back as it was', () => {
    const rng = createRng(4);
    let save = withNewSession(emptySave(), DAY);
    const dealt = deal(save.session!, rng);
    save = withDealt(save, dealt);
    expect(roundTrip(save)).toEqual(save);
  });

  it('starts fresh from anything that is not a save', () => {
    expect(parseSave(null)).toEqual(emptySave());
    expect(parseSave('poker')).toEqual(emptySave());
  });

  it('drops a session or a hand that does not add up, and keeps the rest', () => {
    const good = withNewSession(emptySave(), DAY);
    const s = good.session!;
    const broken = [
      { ...s, started: 'yesterday' },
      { ...s, stacks: [1000, 1000] },
      { ...s, stacks: [1000, 1000, 1000, 1000, -1] },
      { ...s, button: 2 },
      { ...s, hands: 3, button: -1 },
      { ...s, button: 7, hands: 2 },
      { ...s, bought: 999 },
      'session',
    ];
    for (const session of broken) {
      expect(parseSave({ ...good, session, difficulty: 'hard' })).toEqual({
        ...emptySave(),
        difficulty: 'hard',
      });
    }
    const dealt = prototypeHand();
    const playing = withDealt(withNewSession(emptySave(), DAY), dealt);
    const hand = playing.inHand!;
    for (const inHand of [
      { ...hand, hand: 13 },
      { ...hand, button: 1 },
      { ...hand, totals: [20, 0, 0, 0] },
      { ...hand, totals: [2000, 0, 0, 0, 10] },
      { ...hand, folded: [false, false, false, false, 'no'] },
      null,
    ]) {
      expect(parseSave({ ...playing, inHand }).inHand).toBeUndefined();
    }
    const unplayed = withNewSession(emptySave(), DAY);
    expect(
      parseSave({ ...unplayed, inHand: { ...hand, hand: 0, button: -1 } }).inHand,
    ).toBeUndefined();
  });

  it('keeps only sound stats and history', () => {
    const save = parseSave({
      stats: {
        played: 10,
        won: 12,
        lost: 9,
        net: 1.5,
        biggestPot: -4,
        history: [
          { day: DAY, difficulty: 'easy', hands: 3, result: -40 },
          { day: DAY, difficulty: 'impossible', hands: 3, result: 0 },
          { day: 'soon', difficulty: 'easy', hands: 3, result: 0 },
          { day: DAY, difficulty: 'easy', hands: -3, result: 0 },
          { day: DAY, difficulty: 'easy', hands: 3, result: 0.5 },
          7,
        ],
      },
      difficulty: 'impossible',
      speed: 'warp',
      howToSeen: 'yes',
    });
    expect(save).toEqual({
      stats: {
        played: 10,
        won: 10,
        lost: 0,
        net: 0,
        biggestPot: 0,
        history: [{ day: DAY, difficulty: 'easy', hands: 3, result: -40 }],
      },
      difficulty: 'normal',
      speed: 'normal',
      howToSeen: false,
    });
    expect(parseSave({ stats: 'many' }).stats).toEqual(emptySave().stats);
    expect(parseSave({ stats: { history: 'none' } }).stats.history).toEqual([]);
  });
});

describe('the history in words', () => {
  it('says blinds, bets and all-ins as the table shows them', () => {
    expect(
      actionText({ seat: 1, street: 'preflop', move: 'small-blind', put: 5, to: 5, allIn: true }),
    ).toBe('Hà posts 5, all in');
    expect(
      actionText({ seat: 3, street: 'flop', move: 'bet', put: 380, to: 380, allIn: true }),
    ).toBe('Mai bets 380, all in');
    expect(
      actionText({ seat: 0, street: 'turn', move: 'raise', put: 1200, to: 1500, allIn: false }),
    ).toBe('You raise to 1,500');
    expect(actionText({ seat: 7, street: 'turn', move: 'fold', put: 0, to: 0, allIn: false })).toBe(
      'Seat 8 folds',
    );
  });

  it('is used for every move the engine logs', () => {
    const h = play(
      newHand({
        stacks: [1000, 1000, 50, 0, 0],
        button: 0,
        blinds: { small: 10, big: 20 },
        deck: deckFor([]),
      }),
      [0, raise(60)],
      [1, call],
      [2, allIn],
    );
    expect(h.log.map(actionText)).toEqual([
      'Hà posts 10',
      'Dũng posts 20',
      'You raise to 60',
      'Hà calls 50',
      'Dũng calls 30 and is all in',
    ]);
  });
});
