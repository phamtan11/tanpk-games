import { describe, expect, it } from 'vitest';
import { packs } from '../src/content/index.ts';
import type { Pack } from '../src/content/types.ts';
import {
  DAILY_ID,
  FIRST_DAY,
  dailyResult,
  dailySeed,
  dailySet,
  dailyWords,
  dayNumber,
  shareText,
  shortDay,
  startDaily,
  type DailyResult,
} from '../src/logic/daily.ts';
import { addDays } from '../src/logic/dates.ts';
import { ROUND_SIZE, startRound } from '../src/logic/round.ts';
import {
  advance,
  beginDaily,
  emptySave,
  finish,
  parseSave,
  respond,
  type SaveData,
} from '../src/logic/save.ts';

const day = '2026-12-23';
const allIds = packs.flatMap((pack) => pack.words.map((word) => word.id));
const packOf = (id: string) => packs.find((pack) => pack.words.some((word) => word.id === id))?.id;
const cycleDays = Math.floor(allIds.length / ROUND_SIZE);
const set = dailySet(packs);

/** Plays the round in progress to the end: `rights[i]` says how to answer the i-th prompt. */
function play(save: SaveData, rights: (i: number) => boolean, today = day): SaveData {
  let current = save;
  for (let i = 0; current.round; i += 1) {
    const { question } = current.round;
    const choice = rights(i) ? question.answer : (question.answer + 1) % question.options.length;
    current = respond(current, set, { choice, msLeft: 0, usedHint: false }, today).save;
    const round = current.round;
    if (!round) break;
    if (round.index >= round.prompts.length - 1) return current;
    current = advance(current, set);
  }
  return current;
}

describe('dayNumber', () => {
  it('counts whole days from the first day, before it too', () => {
    expect(dayNumber(FIRST_DAY)).toBe(0);
    expect(dayNumber(addDays(FIRST_DAY, 1))).toBe(1);
    expect(dayNumber(addDays(FIRST_DAY, 400))).toBe(400);
    expect(dayNumber(addDays(FIRST_DAY, -1))).toBe(-1);
  });
});

describe('dailyWords', () => {
  it('gives ten different words, the same all day for everyone', () => {
    const words = dailyWords(packs, day);
    expect(words).toHaveLength(ROUND_SIZE);
    expect(new Set(words).size).toBe(ROUND_SIZE);
    for (const id of words) expect(allIds).toContain(id);
    expect(dailyWords(packs, day)).toEqual(words);
    expect(dailyWords(packs, addDays(day, 1))).not.toEqual(words);
  });

  it('shows every word once in a cycle before any comes back', () => {
    expect(cycleDays).toBe(9);
    for (const start of [FIRST_DAY, addDays(FIRST_DAY, cycleDays * 5), addDays(FIRST_DAY, -9)]) {
      const seen = Array.from({ length: cycleDays }, (_, i) =>
        dailyWords(packs, addDays(start, i)),
      ).flat();
      expect(seen.toSorted()).toEqual(allIds.toSorted());
    }
  });

  it('mixes every pack into each day', () => {
    for (let i = -3; i < cycleDays * 2; i += 1) {
      const counts = new Map<string | undefined, number>();
      for (const id of dailyWords(packs, addDays(FIRST_DAY, i))) {
        counts.set(packOf(id), (counts.get(packOf(id)) ?? 0) + 1);
      }
      expect([...counts.values()].toSorted()).toEqual([3, 3, 4]);
    }
  });

  it('copes with fewer words than a round, and packs of different sizes', () => {
    const [meetings] = packs as [Pack, ...Pack[]];
    const small: Pack = { ...meetings, id: 'small', words: meetings.words.slice(0, 4) };
    expect(dailyWords([small], day).toSorted()).toEqual(small.words.map((w) => w.id).toSorted());

    const uneven = [small, { ...meetings, words: meetings.words.slice(4, 20) }];
    const seen = Array.from({ length: 2 }, (_, i) => dailyWords(uneven, addDays(FIRST_DAY, i)));
    expect(seen.flat().toSorted()).toEqual(
      meetings.words
        .slice(0, 20)
        .map((w) => w.id)
        .toSorted(),
    );
  });
});

describe('startDaily', () => {
  it('starts the day’s words in Relaxed, with options from every pack', () => {
    const round = startDaily(packs, {}, day);
    expect(round.packId).toBe(DAILY_ID);
    expect(round.daily).toBe(day);
    expect(round.mode).toBe('relaxed');
    expect(round.seed).toBe(20261223);
    expect(round.prompts.map((p) => p.wordId)).toEqual(dailyWords(packs, day));
    expect(set.words).toHaveLength(allIds.length);
  });

  it('asks everyone the same first question, whatever they know', () => {
    const [first] = dailyWords(packs, day);
    const known = { [first ?? '']: { box: 3, due: day, seen: 3, misses: 0, lastCorrect: true } };
    expect(startDaily(packs, known, day).question).toEqual(startDaily(packs, {}, day).question);
    expect(startDaily(packs, known, day).newWords).not.toContain(first);
  });

  it('seeds the questions with the date', () => {
    expect(dailySeed('2026-12-23')).toBe(20261223);
    expect(dailySeed('2027-01-05')).toBe(20270105);
  });
});

describe('a daily round, saved and finished', () => {
  const start = (save: SaveData = emptySave('meetings')) => beginDaily(save, packs, day);

  it('keeps the pack and mode the player chose', () => {
    const chosen: SaveData = {
      ...emptySave('incidents'),
      choice: { packId: 'incidents', mode: 'sprint' },
    };
    const save = start(chosen);
    expect(save.choice).toEqual({ packId: 'incidents', mode: 'sprint' });
    expect(save.round?.daily).toBe(day);
  });

  it('records the result, and moves its words between boxes, but not a pack’s stars', () => {
    const played = play(start(), (i) => i !== 1);
    const { save, summary, previousBest, daily } = finish(played);
    expect(summary.correct).toBe(9);
    expect(previousBest).toBeUndefined();
    expect(save.round).toBeUndefined();
    expect(save.packs).toEqual({});
    expect(daily).toEqual(save.daily);
    expect(save.daily).toMatchObject({ day, correct: 9, total: 10, score: summary.score });
    expect(save.daily?.firstTries).toEqual([true, false, ...Array<boolean>(8).fill(true)]);
    const words = dailyWords(packs, day);
    expect(save.words[words[0] ?? '']?.box).toBe(1);
    expect(save.words[words[1] ?? '']).toMatchObject({ box: 1, lastCorrect: false });
  });

  it('keeps a day’s first finish, and replaces an older day’s', () => {
    const first = finish(play(start(), () => false)).save;
    const again = finish(play(start(first), () => true));
    expect(again.save.daily?.correct).toBe(0);
    expect(again.daily?.correct).toBe(0);
    expect(again.summary.correct).toBe(10);

    const tomorrow = addDays(day, 1);
    const next = finish(play(beginDaily(again.save, packs, tomorrow), () => true, tomorrow));
    expect(next.save.daily).toMatchObject({ day: tomorrow, correct: 10 });

    // An older day's round, finished later, doesn't replace a newer result.
    const older = play(start(), () => true).round;
    if (!older) throw new Error('The round ended before its last answer');
    const late = finish({ ...next.save, round: older });
    expect(late.save.daily?.day).toBe(tomorrow);
    expect(late.daily).toMatchObject({ day, correct: 10 });
  });

  it('survives a reload, mid-round and finished', () => {
    const mid = play(start(), () => true);
    const reloaded = parseSave(JSON.parse(JSON.stringify(mid)), packs);
    expect(reloaded.round).toEqual(mid.round);

    const done = finish(mid).save;
    expect(parseSave(JSON.parse(JSON.stringify(done)), packs).daily).toEqual(done.daily);
  });

  it('drops a saved result or round that doesn’t add up', () => {
    const result: DailyResult = {
      day,
      score: 1340,
      correct: 2,
      total: 3,
      firstTries: [true, false, true],
    };
    const parse = (daily: unknown) => parseSave({ daily }, packs).daily;
    expect(parse(result)).toEqual(result);
    expect(parse({ ...result, correct: 3 })).toBeUndefined();
    expect(parse({ ...result, total: 4 })).toBeUndefined();
    expect(parse({ ...result, firstTries: [true, 'no', true] })).toBeUndefined();
    expect(parse({ ...result, firstTries: 'yes' })).toBeUndefined();
    expect(parse({ ...result, day: '2026-02-30' })).toBeUndefined();
    expect(parse({ ...result, score: -1 })).toBeUndefined();
    expect(parse('1340')).toBeUndefined();

    const round = start().round;
    const withoutDay = { ...round, daily: undefined };
    expect(parseSave({ round: withoutDay }, packs).round).toBeUndefined();
    // A pack round can't claim to be a daily one.
    const pack = startRound(packs[0] as Pack, {}, 'relaxed', day, 7);
    expect(parseSave({ round: { ...pack, daily: day } }, packs).round).toBeUndefined();
    expect(parseSave({ round: pack }, packs).round).toEqual(pack);
  });
});

describe('dailyResult and shareText', () => {
  it('writes the day the same way in every browser', () => {
    expect(shortDay('2026-12-23')).toBe('23 Dec 2026');
    expect(shortDay('2027-09-01')).toBe('1 Sep 2027');
  });

  it('has no result for a pack round', () => {
    expect(dailyResult(startRound(packs[0] as Pack, {}, 'relaxed', day, 1))).toBeUndefined();
  });

  it('counts first tries only: practice of a missed word isn’t in it', () => {
    const played = play(beginDaily(emptySave('meetings'), packs, day), (i) => i !== 0);
    const round = played.round;
    expect(round?.answers.filter((a) => a.retry)).toHaveLength(1);
    expect(round && dailyResult(round)).toMatchObject({ correct: 9, total: 10 });
  });

  it('shares the date, the score and a square for each word, but not the words', () => {
    const result: DailyResult = {
      day,
      score: 1340,
      correct: 9,
      total: 10,
      firstTries: [true, true, false, true, true, true, true, true, true, true],
    };
    const text = shareText(result, 'https://play.tanpk.id.vn/games/english/vocabulary-challenge/');
    expect(text).toBe(
      [
        'Vocabulary Challenge, 23 Dec 2026: 9/10, 1,340 points',
        '🟩🟩🟧🟩🟩🟩🟩🟩🟩🟩',
        'https://play.tanpk.id.vn/games/english/vocabulary-challenge/',
      ].join('\n'),
    );
    for (const id of dailyWords(packs, day)) expect(text).not.toContain(id);
  });
});
