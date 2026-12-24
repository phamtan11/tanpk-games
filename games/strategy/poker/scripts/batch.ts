/**
 * The batch report (docs/poker-concept.md, Opponents): tables of computer players play hands, and
 * it prints each style's VPIP and PFR against the targets, how the difficulties do against each
 * other, and how long a decision takes. Seat 0, yours in the game, is played by a Strategic player.
 * Stacks go back to 1,000 every 100 hands, as if a new session started, and anyone who runs out
 * buys in again. Every table is dealt the same cards.
 * A decision slower than 50 ms is timed again on the same hand: a garbage collection or the system
 * can pause any program for a moment, and only a decision that is slow again counts as a failure.
 * Run: pnpm --filter @tanpk-games/poker batch [hands per table]
 */
import { createRng } from '@tanpk-games/platform';
import { newDeck } from '../src/logic/cards.ts';
import { newHand, stacksAfter } from '../src/logic/hand.ts';
import { OPPONENTS, SEAT_COUNT } from '../src/logic/players.ts';
import { BLINDS, BUY_IN, type Difficulty } from '../src/logic/session.ts';
import { act, type Profile } from '../src/logic/ai/decide.ts';
import { emptyReads, readHand } from '../src/logic/ai/reads.ts';
import { playOut, preflopPlay } from '../src/logic/ai/table.ts';
import { TARGETS } from '../src/logic/ai/personality.ts';

const HANDS = Number(process.argv[2] ?? 10_000);
const SESSION = 100;
const SEED = 20261224;
const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const bbPer100 = (chips: number) => ((chips / BLINDS.big) * 100) / HANDS;

interface Run {
  readonly vpip: number[];
  readonly pfr: number[];
  /** Chips won or lost per seat, every buy-in counted. */
  readonly net: number[];
  readonly times: number[];
  /** Decisions over 50 ms, and those still over 50 ms when timed again. */
  readonly slow: number;
  readonly slowAgain: number;
  readonly adjusted: number;
  readonly cut: number;
}

const LIMIT = 50;

function run(profiles: readonly Profile[]): Run {
  const deals = createRng(SEED);
  const decisions = createRng(SEED + 1);
  const dealt = profiles.map(() => 0);
  const vpip = profiles.map(() => 0);
  const pfr = profiles.map(() => 0);
  const net = profiles.map(() => 0);
  const times: number[] = [];
  let adjusted = 0;
  let cut = 0;
  let slow = 0;
  let slowAgain = 0;
  let stacks: number[] = [];
  let bought: number[] = [];
  let reads = emptyReads(SEAT_COUNT);
  let button = deals.int(0, SEAT_COUNT - 1);
  const settle = () => stacks.forEach((s, i) => (net[i]! += s - bought[i]!));

  for (let n = 0; n < HANDS; n++) {
    if (n % SESSION === 0) {
      if (n > 0) settle();
      stacks = profiles.map(() => BUY_IN);
      bought = profiles.map(() => BUY_IN);
      reads = emptyReads(SEAT_COUNT);
    }
    stacks = stacks.map((s, i) => (s > 0 ? s : ((bought[i]! += BUY_IN), BUY_IN)));
    const hand = newHand({ stacks, button, blinds: BLINDS, deck: deals.shuffle(newDeck()) });
    const played = playOut(hand, profiles, decisions, {
      reads,
      timed: (ms, d, before) => {
        times.push(ms);
        if (ms >= LIMIT) {
          slow++;
          const started = performance.now();
          act(before, profiles[d.seat]!, createRng(n), { reads });
          if (performance.now() - started >= LIMIT) slowAgain++;
        }
        if (d.adjusted) adjusted++;
        const wanted = profiles[d.seat]!.difficulty;
        if (d.deals > 0 && d.deals < (wanted === 'hard' ? 1000 : 300)) cut++;
      },
    });
    preflopPlay(played.hand).forEach((p, i) => {
      if (!p.dealt) return;
      dealt[i]!++;
      if (p.voluntary) vpip[i]!++;
      if (p.raised) pfr[i]!++;
    });
    reads = readHand(reads, played.hand.log);
    stacks = stacksAfter(played.hand);
    button = (button + 1) % SEAT_COUNT;
  }
  settle();
  return {
    vpip: vpip.map((v, i) => v / dealt[i]!),
    pfr: pfr.map((v, i) => v / dealt[i]!),
    net,
    times,
    slow,
    slowAgain,
    adjusted,
    cut,
  };
}

const table = (you: Profile, others: Difficulty): Profile[] => [
  you,
  ...OPPONENTS.map((o) => ({ style: o.style, difficulty: others })),
];

let failures = 0;
const fail = (message: string) => {
  failures++;
  console.log(`  FAIL: ${message}`);
};

console.log(`${HANDS.toLocaleString('en')} hands per table.\n`);
for (const difficulty of ['easy', 'normal', 'hard'] as const) {
  const started = performance.now();
  const r = run(table({ style: 'strategic', difficulty }, difficulty));
  const seconds = ((performance.now() - started) / 1000).toFixed(0);
  const sorted = [...r.times].sort((a, b) => a - b);
  const mean = r.times.reduce((a, b) => a + b, 0) / r.times.length;
  const p99 = sorted[Math.floor(0.99 * (sorted.length - 1))]!;
  const max = sorted[sorted.length - 1]!;
  console.log(`${difficulty} table (${seconds} s)`);
  OPPONENTS.forEach((o, k) => {
    const seat = k + 1;
    const target = TARGETS[o.style];
    const vpip = r.vpip[seat]!;
    const pfr = r.pfr[seat]!;
    const inRange = (x: number, [lo, hi]: readonly [number, number]) => x >= lo && x <= hi;
    const ok = inRange(vpip, target.vpip) && inRange(pfr, target.pfr);
    console.log(
      `  ${o.name.padEnd(5)} ${o.style.padEnd(12)} VPIP ${pct(vpip).padStart(6)}  PFR ${pct(pfr).padStart(6)}  ` +
        `${bbPer100(r.net[seat]!).toFixed(1).padStart(6)} bb/100${difficulty === 'normal' ? (ok ? '' : '  out of range') : ''}`,
    );
    if (difficulty === 'normal' && !ok) {
      fail(`${o.style} at Normal: VPIP ${pct(vpip)}, PFR ${pct(pfr)}`);
    }
  });
  console.log(
    `  Seat 0 strategic   VPIP ${pct(r.vpip[0]!).padStart(6)}  PFR ${pct(r.pfr[0]!).padStart(6)}  ${bbPer100(r.net[0]!).toFixed(1).padStart(6)} bb/100`,
  );
  console.log(
    `  decisions: ${r.times.length.toLocaleString('en')}, mean ${mean.toFixed(2)} ms, 99th percentile ${p99.toFixed(1)} ms, slowest ${max.toFixed(1)} ms` +
      (r.cut ? `, ${r.cut} simulations cut short` : ''),
  );
  if (r.slow) {
    console.log(
      `  ${r.slow} over ${LIMIT} ms, of which ${r.slowAgain} again when timed a second time`,
    );
  }
  if (r.slowAgain) fail(`${r.slowAgain} decisions took ${LIMIT} ms or more`);
  if (r.adjusted) fail(`${r.adjusted} decisions had to be made legal`);
  console.log('');
}

console.log('Seat 0 against a table of four:');
for (const [you, others] of [
  ['hard', 'easy'],
  ['normal', 'easy'],
  ['hard', 'normal'],
  ['normal', 'normal'],
] as const) {
  const r = run(table({ style: 'strategic', difficulty: you }, others));
  const won = bbPer100(r.net[0]!);
  console.log(
    `  ${you} strategic against ${others}: ${won.toFixed(1)} bb/100 (${r.net[0]!.toLocaleString('en')} chips)`,
  );
  if (you === 'hard' && others === 'easy' && r.net[0]! <= 0) fail('Hard lost chips to Easy');
}
console.log(
  '  Over 10,000 hands, a difference of about 15 bb/100 between two lines can be luck alone.',
);

console.log(failures === 0 ? '\nEvery check passed.' : `\n${failures} checks failed.`);
process.exitCode = failures === 0 ? 0 : 1;
