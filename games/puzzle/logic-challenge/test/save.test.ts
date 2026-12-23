import { describe, expect, it } from 'vitest';
import {
  answer,
  currentGrid,
  startDaily,
  startRound,
  useHint,
  type Round,
} from '../src/logic/round.ts';
import {
  dailyDone,
  emptySave,
  parseSave,
  report,
  withAnswer,
  withHowToSeen,
  withRound,
  type SaveData,
} from '../src/logic/save.ts';

/** Plays every grid right (or wrong), saving after each pick as the game does. */
function playAll(save: SaveData, right = true): SaveData {
  let s = save;
  while (s.round && s.round.results.length < (s.round.mode === 'daily' ? 5 : 10)) {
    const grid = currentGrid(s.round);
    const done = answer(s.round, right ? grid.answer : (grid.answer + 1) % 4);
    if (!done) throw new Error('pick refused');
    s = withAnswer(s, done);
  }
  return s;
}

describe('saved data', () => {
  it('starts empty, and reads nonsense as empty', () => {
    expect(parseSave(undefined)).toEqual(emptySave());
    expect(parseSave('x')).toEqual(emptySave());
    expect(parseSave({ best: -5, topLevel: 'x', found: 'all', howToSeen: 'yes' })).toEqual(
      emptySave(),
    );
  });

  it('round-trips a game in progress through JSON', () => {
    let s = withRound(emptySave(), startRound(123));
    const grid = currentGrid(s.round!);
    s = withAnswer(s, answer(s.round!, grid.answer)!);
    s = withRound(s, useHint(s.round!));
    s = withHowToSeen(s);
    expect(parseSave(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('drops rounds that are invalid, too long or not really today', () => {
    const bad: unknown[] = [
      { mode: 'round', seed: -1, results: [], hinted: false },
      { mode: 'round', seed: 2 ** 33, results: [], hinted: false },
      { mode: 'round', seed: 1, results: ['maybe'], hinted: false },
      { mode: 'round', seed: 1, results: Array(11).fill('right'), hinted: false },
      { mode: 'daily', seed: 1, day: '2026-12-24', results: [], hinted: false },
      {
        mode: 'daily',
        seed: startDaily('2026-12-24').seed,
        day: '2026-12-24',
        results: Array(6).fill('right'),
      },
      { mode: 'puzzle', seed: 1, results: [] },
    ];
    for (const round of bad) expect(parseSave({ round }).round).toBeUndefined();
    expect(parseSave({ round: startDaily('2026-12-24') }).round).toEqual(startDaily('2026-12-24'));
  });

  it('keeps only known rules, in order, and a consistent day result', () => {
    expect(parseSave({ found: ['plus-count', 'same-shape', 'cheat'] }).found).toEqual([
      'same-shape',
      'plus-count',
    ]);
    const daily = {
      day: '2026-12-24',
      score: 1550,
      right: 4,
      total: 5,
      results: ['right', 'right', 'hint', 'right', 'wrong'],
    };
    expect(parseSave({ daily }).daily).toEqual(daily);
    expect(parseSave({ daily: { ...daily, right: 5 } }).daily).toBeUndefined();
    expect(parseSave({ daily: { ...daily, day: 'today' } }).daily).toBeUndefined();
    expect(parseSave({ topLevel: 99 }).topLevel).toBe(7);
  });

  it('records the best round and highest level when a round ends', () => {
    let s = playAll(withRound(emptySave(), startRound(8)));
    expect(s).toMatchObject({ best: 4900, topLevel: 7 });
    expect(s.found.length).toBeGreaterThan(3);
    s = playAll(withRound(s, startRound(9)), false);
    expect(s).toMatchObject({ best: 4900, topLevel: 7 });
  });

  it("keeps a day's first finish as its result", () => {
    let s = playAll(withRound(emptySave(), startDaily('2026-12-24')), false);
    expect(s.daily).toMatchObject({ day: '2026-12-24', right: 0 });
    s = playAll(withRound(s, startDaily('2026-12-24')));
    expect(dailyDone(s, '2026-12-24')?.right).toBe(0);
    expect(dailyDone(s, '2026-12-25')).toBeUndefined();
    expect(s.best).toBe(0);
  });
});

describe('the shelf summary', () => {
  it('says where a round is, then how it went', () => {
    const r: Round = startRound(4);
    expect(report(r)).toEqual({ completed: false, summary: 'Grid 1 of 10, level 1' });
    const done = playAll(withRound(emptySave(), r)).round!;
    expect(report(done)).toEqual({
      completed: true,
      score: 4900,
      summary: '4,900 points, level 7',
    });
  });

  it("says how today's grids went", () => {
    const today = startDaily('2026-12-24');
    expect(report(today).summary).toBe("Today's grids, grid 1 of 5, level 3");
    const done = playAll(withRound(emptySave(), today)).round!;
    expect(report(done)).toEqual({
      completed: true,
      score: 2500,
      summary: "5 of 5, Today's grids",
    });
  });
});
