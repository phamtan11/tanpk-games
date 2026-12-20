import { describe, expect, it } from 'vitest';
import { packs } from '../src/content/index.ts';
import type { Pack } from '../src/content/types.ts';
import { addDays } from '../src/logic/dates.ts';
import {
  answer,
  chooseWords,
  isLastPrompt,
  next,
  RETRY_AFTER,
  ROUND_SIZE,
  startRound,
  summarize,
  type Progress,
  type Round,
} from '../src/logic/round.ts';
import type { WordProgress } from '../src/logic/scheduler.ts';

const [pack] = packs as [Pack, ...Pack[]];
const today = '2026-12-20';
const ids = pack.words.map((w) => w.id);

const learnt = (box: number, due: string): WordProgress => ({
  box,
  due,
  seen: box,
  misses: 0,
  lastCorrect: true,
});

const right = (round: Round, msLeft = 0, usedHint = false) =>
  answer(round, pack, { choice: round.question.answer, msLeft, usedHint });
const wrong = (round: Round) =>
  answer(round, pack, { choice: (round.question.answer + 1) % 4, msLeft: 0, usedHint: false });

describe('chooseWords', () => {
  it('gives a new player ten new words', () => {
    const chosen = chooseWords(pack, {}, today, 1);
    expect(chosen).toHaveLength(ROUND_SIZE);
    expect(new Set(chosen).size).toBe(ROUND_SIZE);
  });

  it('starts with up to four due words, oldest first, then new words', () => {
    const progress: Progress = Object.fromEntries([
      [ids[0], learnt(2, today)],
      [ids[1], learnt(1, addDays(today, -3))],
      [ids[2], learnt(3, addDays(today, -1))],
      [ids[3], learnt(2, addDays(today, -2))],
      [ids[4], learnt(2, addDays(today, -5))],
      [ids[5], learnt(4, addDays(today, 5))],
    ]);
    const chosen = chooseWords(pack, progress, today, 7);
    expect(chosen.slice(0, 4)).toEqual([ids[4], ids[1], ids[3], ids[2]]);
    expect(chosen).not.toContain(ids[0]);
    expect(chosen).not.toContain(ids[5]);
    expect(chosen.slice(4).every((id) => !progress[id])).toBe(true);
  });

  it('reviews more words when few new ones are left, and practises ahead when none are due', () => {
    const allSeen: Progress = Object.fromEntries(
      ids.map((id, i) => [id, learnt(2, i < 3 ? today : addDays(today, i))]),
    );
    const chosen = chooseWords(pack, allSeen, today, 3);
    expect(chosen).toHaveLength(ROUND_SIZE);
    expect(chosen.slice(0, 3).sort()).toEqual(ids.slice(0, 3).sort());
    expect(chosen.slice(3)).toEqual(ids.slice(3, 10));
  });
});

describe('a round', () => {
  it('mixes question types, never the same type twice in a row', () => {
    const round = startRound(pack, {}, 'relaxed', today, 11);
    expect(round.prompts).toHaveLength(ROUND_SIZE);
    for (let i = 1; i < round.prompts.length; i++) {
      expect(round.prompts[i]?.type).not.toBe(round.prompts[i - 1]?.type);
    }
    expect(round.newWords).toHaveLength(ROUND_SIZE);
  });

  it('scores a perfect Relaxed round with the streak multipliers', () => {
    let round = startRound(pack, {}, 'relaxed', today, 5);
    const earned: number[] = [];
    for (;;) {
      const result = right(round);
      earned.push(result.outcome.points);
      round = result.round;
      if (isLastPrompt(round)) break;
      round = next(round, pack);
    }
    expect(earned).toEqual([100, 100, 100, 150, 150, 150, 150, 200, 200, 200]);
    expect(summarize(round)).toMatchObject({
      score: 1500,
      correct: 10,
      total: 10,
      bestStreak: 10,
      stars: 3,
      learned: 10,
      missed: [],
    });
  });

  it('brings a missed word back two prompts later, as another type, for practice', () => {
    let round = startRound(pack, {}, 'sprint', today, 9);
    const missed = round.prompts[0];
    const result = wrong(round);
    expect(result.outcome).toEqual({ correct: false, retry: false, points: 0, multiplier: 1 });
    round = result.round;
    const retry = round.prompts[1 + RETRY_AFTER];
    expect(retry).toEqual({ wordId: missed?.wordId, type: expect.any(String), retry: true });
    expect(retry?.type).not.toBe(missed?.type);
    expect(round.prompts).toHaveLength(ROUND_SIZE + 1);

    // Two right answers, then the practice question: right, but no points or streak.
    for (let i = 0; i < RETRY_AFTER; i++) round = right(next(round, pack), 12000).round;
    expect(round.streak).toBe(2);
    round = next(round, pack);
    expect(round.question.wordId).toBe(missed?.wordId);
    const practice = right(round, 12000);
    expect(practice.outcome).toEqual({ correct: true, retry: true, points: 0, multiplier: 1 });
    expect(practice.round.streak).toBe(2);
    expect(practice.round.score).toBe(round.score);
    expect(practice.round.stair).toEqual(round.stair);
  });

  it('puts the retry at the end when the miss is near the end', () => {
    let round = startRound(pack, {}, 'relaxed', today, 4);
    for (let i = 0; i < ROUND_SIZE - 1; i++) round = next(right(round).round, pack);
    round = wrong(round).round;
    expect(round.prompts).toHaveLength(ROUND_SIZE + 1);
    expect(round.prompts.at(-1)?.retry).toBe(true);
    expect(isLastPrompt(round)).toBe(false);
  });

  it('counts a Sprint time-out as a miss', () => {
    const round = startRound(pack, {}, 'sprint', today, 2);
    const result = answer(round, pack, { choice: null, msLeft: 0, usedHint: false });
    expect(result.outcome.correct).toBe(false);
    expect(result.round.answers[0]?.timedOut).toBe(true);
  });

  it('adds the speed bonus and takes off the hint', () => {
    const round = startRound(pack, {}, 'sprint', today, 2);
    expect(right(round, 6000).outcome.points).toBe(125);
    expect(right(round, 6000, true).outcome.points).toBe(105);
  });

  it('makes the wrong options harder after two right answers', () => {
    let round = startRound(pack, {}, 'relaxed', today, 8);
    round = next(right(round).round, pack);
    expect(round.stair.level).toBe(0);
    round = next(right(round).round, pack);
    expect(round.stair.level).toBe(1);
    round = next(wrong(round).round, pack);
    expect(round.stair.level).toBe(0);
  });

  it('refuses steps out of order', () => {
    const round = startRound(pack, {}, 'relaxed', today, 1);
    expect(() => next(round, pack)).toThrow();
    const answered = right(round).round;
    expect(() => right(answered)).toThrow();
  });

  it('summarises first tries only', () => {
    let round = startRound(pack, {}, 'relaxed', today, 6);
    const first = round.prompts[0]?.wordId;
    round = wrong(round).round;
    for (;;) {
      if (isLastPrompt(round)) break;
      round = next(round, pack);
      round = right(round).round;
    }
    expect(summarize(round)).toMatchObject({
      correct: 9,
      total: 10,
      stars: 2,
      learned: 9,
      missed: [first],
    });
  });
});
