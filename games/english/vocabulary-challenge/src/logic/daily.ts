/**
 * The daily challenge (docs/first-games-concept.md, "Replayability"): the same ten words for
 * everyone on a given day, from every pack, without a timer. There's no server: the date is the
 * seed, so every browser picks the same words, question types and sentences.
 *
 * The words come from a cycle that shows every word once before any comes back. With 90 words a
 * cycle is 9 days. The packs take turns in it, so every day mixes them all.
 */
import { createRng } from '@tanpk-games/platform';
import type { Pack, WordSet } from '../content/types.ts';
import type { Day } from './dates.ts';
import { ROUND_SIZE, roundWith, type Progress, type Round } from './round.ts';

/** A daily round's packId. */
export const DAILY_ID = 'daily';
/** Day 0 of the first cycle. */
export const FIRST_DAY: Day = '2026-12-21';

const DAY_MS = 24 * 60 * 60 * 1000;

function utc(day: Day): number {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

/** Whole days from FIRST_DAY to `day`, negative before it. */
export function dayNumber(day: Day): number {
  return Math.round((utc(day) - utc(FIRST_DAY)) / DAY_MS);
}

/** Every word of every pack as one set: a daily round's options come from all of them. */
export function dailySet(packs: readonly Pack[]): WordSet {
  return { id: DAILY_ID, words: packs.flatMap((pack) => pack.words) };
}

/** A cycle's order: each pack shuffled for that cycle, then the packs take turns. */
function cycleOrder(packs: readonly Pack[], cycle: number): string[] {
  const queues = packs.map((pack) =>
    createRng(`daily:${cycle}:${pack.id}`).shuffle(pack.words.map((word) => word.id)),
  );
  const longest = Math.max(0, ...queues.map((queue) => queue.length));
  const order: string[] = [];
  for (let i = 0; i < longest; i += 1) {
    for (const queue of queues) {
      const id = queue[i];
      if (id !== undefined) order.push(id);
    }
  }
  return order;
}

/** The day's ten words, in the order they're asked. */
export function dailyWords(packs: readonly Pack[], day: Day): string[] {
  const total = packs.reduce((sum, pack) => sum + pack.words.length, 0);
  const days = Math.max(1, Math.floor(total / ROUND_SIZE));
  const number = dayNumber(day);
  const cycle = Math.floor(number / days);
  const slot = number - cycle * days;
  const ids = cycleOrder(packs, cycle).slice(slot * ROUND_SIZE, (slot + 1) * ROUND_SIZE);
  // Shuffled, so the packs' turns don't show.
  return createRng(`daily:${day}`).shuffle(ids);
}

/** The seed for a day's questions: 20261223 for 2026-12-23. */
export function dailySeed(day: Day): number {
  return Number(day.replaceAll('-', ''));
}

/** A daily round. It's always Relaxed: nobody is rushed, and every score can be compared. */
export function startDaily(packs: readonly Pack[], progress: Progress, day: Day): Round {
  const words = dailyWords(packs, day);
  return {
    ...roundWith(dailySet(packs), words, progress, 'relaxed', dailySeed(day)),
    daily: day,
  };
}

/** What a finished daily round is remembered by, and shared as. */
export interface DailyResult {
  day: Day;
  score: number;
  /** Right at the first try, out of `total` words. */
  correct: number;
  total: number;
  /** Each word in the order asked: right at the first try or not. The share text's squares. */
  firstTries: boolean[];
}

export function dailyResult(round: Round): DailyResult | undefined {
  if (round.daily === undefined) return undefined;
  const first = round.answers.filter((a) => !a.retry);
  return {
    day: round.daily,
    score: round.score,
    correct: first.filter((a) => a.correct).length,
    total: first.length,
    firstTries: first.map((a) => a.correct),
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "23 Dec 2026", the same in every browser. */
export function shortDay(day: Day): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return `${date} ${MONTHS[month - 1] ?? ''} ${year}`;
}

/**
 * The text to share: "Vocabulary Challenge, 23 Dec 2026: 9/10, 1,340 points", a square for each
 * word (green right first time, orange not), and the game's address. No words: it doesn't give
 * the answers away.
 */
export function shareText(result: DailyResult, url: string): string {
  const squares = result.firstTries.map((right) => (right ? '🟩' : '🟧')).join('');
  const score = result.score.toLocaleString('en');
  return [
    `Vocabulary Challenge, ${shortDay(result.day)}: ${result.correct}/${result.total}, ${score} points`,
    squares,
    url,
  ].join('\n');
}
