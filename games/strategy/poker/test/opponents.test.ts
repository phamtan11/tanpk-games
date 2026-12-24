/**
 * Tables of computer players, as in the batch script but smaller: opponents never need their
 * actions corrected, can't be swayed by cards they can't see, and play their styles.
 * POKER_HANDS scales the counts (10,000 means the full sizes below).
 */
import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { newDeck, type Card } from '../src/logic/cards.ts';
import { apply, newHand, stacksAfter, type Hand } from '../src/logic/hand.ts';
import { OPPONENTS, SEAT_COUNT } from '../src/logic/players.ts';
import { BLINDS, BUY_IN, type Difficulty } from '../src/logic/session.ts';
import { act, type Profile } from '../src/logic/ai/decide.ts';
import { TARGETS } from '../src/logic/ai/personality.ts';
import { emptyReads, readHand } from '../src/logic/ai/reads.ts';
import { playOut, preflopPlay } from '../src/logic/ai/table.ts';
import { SLOW } from './helpers.ts';

const SCALE = Number(process.env.POKER_HANDS ?? 10_000) / 10_000;
const count = (n: number) => Math.max(20, Math.round(n * SCALE));
const frozen = () => 0;

const table = (you: Profile, others: Difficulty): Profile[] => [
  you,
  ...OPPONENTS.map((o) => ({ style: o.style, difficulty: others })),
];

/** The same hand, with everyone else's cards and the deck dealt again. */
function redealHidden(h: Hand, seat: number, seed: number): Hand {
  const hidden: Card[] = [...h.holes.flatMap((cards, i) => (i === seat ? [] : cards)), ...h.deck];
  const shuffled = createRng(seed).shuffle(hidden);
  let next = 0;
  const holes = h.holes.map((cards, i) =>
    i === seat || cards.length === 0 ? cards : shuffled.slice(next, (next += 2)),
  );
  return { ...h, holes, deck: shuffled.slice(next) };
}

describe.each(['easy', 'normal', 'hard'] as const)('a %s table', (difficulty) => {
  const hands = count(difficulty === 'easy' ? 3000 : difficulty === 'normal' ? 400 : 150);

  it(
    `plays ${hands} hands without an action needing correction or a chip going missing`,
    () => {
      const deals = createRng(1);
      const rng = createRng(2);
      const profiles = table({ style: 'strategic', difficulty }, difficulty);
      let stacks = profiles.map(() => BUY_IN);
      let reads = emptyReads(SEAT_COUNT);
      const reasons = new Set<string>();
      for (let n = 0; n < hands; n++) {
        stacks = stacks.map((s) => (s > 0 ? s : BUY_IN));
        const total = stacks.reduce((a, b) => a + b, 0);
        const hand = newHand({
          stacks,
          button: n % SEAT_COUNT,
          blinds: BLINDS,
          deck: deals.shuffle(newDeck()),
        });
        const out = playOut(hand, profiles, rng, { reads, clock: frozen });
        for (const d of out.decisions) {
          expect(d.adjusted).toBe(false);
          reasons.add(d.reason);
        }
        stacks = stacksAfter(out.hand);
        expect(stacks.reduce((a, b) => a + b, 0)).toBe(total);
        reads = readHand(reads, out.hand.log);
      }
      if (difficulty === 'easy') {
        expect(reasons).toContain('hunch');
        for (const never of ['bluff', 'semi-bluff', 'steal', 'trap'])
          expect(reasons).not.toContain(never);
      } else {
        expect(reasons).not.toContain('hunch');
        expect(reasons).toContain('bluff');
        expect(reasons).toContain('steal');
        expect(reasons).toContain('pot-odds');
        expect(reasons.has('semi-bluff')).toBe(difficulty === 'hard');
        expect(reasons.has('trap')).toBe(difficulty === 'hard');
      }
    },
    SLOW,
  );

  it(
    "never changes a decision when other players' cards and the deck change",
    () => {
      const deals = createRng(3);
      const rng = createRng(4);
      const profiles = table({ style: 'strategic', difficulty }, difficulty);
      let checked = 0;
      for (let n = 0; n < count(difficulty === 'hard' ? 40 : 150); n++) {
        let h = newHand({
          stacks: profiles.map(() => BUY_IN),
          button: n % SEAT_COUNT,
          blinds: BLINDS,
          deck: deals.shuffle(newDeck()),
        });
        while (h.toAct !== null) {
          const seat = h.toAct;
          const seed = rng.int(0, 2 ** 31);
          const options = { reads: emptyReads(SEAT_COUNT), clock: frozen };
          const seen = act(h, profiles[seat]!, createRng(seed), options);
          const other = act(
            redealHidden(h, seat, seed + 1),
            profiles[seat]!,
            createRng(seed),
            options,
          );
          expect(other).toEqual(seen);
          checked++;
          const out = apply(h, seat, seen.action);
          if (!out.ok) throw new Error(out.error.message);
          h = out.hand;
        }
      }
      expect(checked).toBeGreaterThan(count(100));
    },
    SLOW,
  );
});

describe('the styles at Normal', () => {
  it('fall in the VPIP and PFR ranges before the flop', () => {
    const hands = count(6000);
    const deals = createRng(5);
    const rng = createRng(6);
    const profiles = table({ style: 'strategic', difficulty: 'normal' }, 'normal');
    const vpip = profiles.map(() => 0);
    const pfr = profiles.map(() => 0);
    for (let n = 0; n < hands; n++) {
      const hand = newHand({
        stacks: profiles.map(() => BUY_IN),
        button: n % SEAT_COUNT,
        blinds: BLINDS,
        deck: deals.shuffle(newDeck()),
      });
      const out = playOut(hand, profiles, rng, { preflopOnly: true });
      preflopPlay(out.hand).forEach((p, i) => {
        if (p.voluntary) vpip[i]!++;
        if (p.raised) pfr[i]!++;
      });
    }
    // A small run can't hold the ranges tightly: allow 3 points either side.
    const slack = SCALE >= 1 ? 0.03 : 0.08;
    OPPONENTS.forEach((o, k) => {
      const target = TARGETS[o.style];
      const v = vpip[k + 1]! / hands;
      const r = pfr[k + 1]! / hands;
      expect(v, `${o.style} VPIP`).toBeGreaterThanOrEqual(target.vpip[0] - slack);
      expect(v, `${o.style} VPIP`).toBeLessThanOrEqual(target.vpip[1] + slack);
      expect(r, `${o.style} PFR`).toBeGreaterThanOrEqual(target.pfr[0] - slack);
      expect(r, `${o.style} PFR`).toBeLessThanOrEqual(target.pfr[1] + slack);
    });
    // The styles differ from each other as the concept orders them.
    const [, ha, dung, mai, quan] = vpip;
    expect(ha!).toBeLessThan(quan!);
    expect(quan!).toBeLessThan(dung!);
    expect(dung!).toBeLessThan(mai!);
    expect(pfr[3]!).toBeLessThan(pfr[2]!);
  });
});

describe('the difficulties', () => {
  it(
    'let a Hard player win chips from a table of Easy ones',
    () => {
      const hands = count(800);
      const deals = createRng(7);
      const rng = createRng(8);
      const profiles = table({ style: 'strategic', difficulty: 'hard' }, 'easy');
      let stacks = profiles.map(() => BUY_IN);
      let bought = BUY_IN;
      let reads = emptyReads(SEAT_COUNT);
      for (let n = 0; n < hands; n++) {
        stacks = stacks.map((s, i) => (s > 0 ? s : ((bought += i === 0 ? BUY_IN : 0), BUY_IN)));
        const hand = newHand({
          stacks,
          button: n % SEAT_COUNT,
          blinds: BLINDS,
          deck: deals.shuffle(newDeck()),
        });
        const out = playOut(hand, profiles, rng, { reads, clock: frozen });
        stacks = stacksAfter(out.hand);
        reads = readHand(reads, out.hand.log);
      }
      expect(stacks[0]! - bought).toBeGreaterThan(0);
    },
    SLOW,
  );
});
