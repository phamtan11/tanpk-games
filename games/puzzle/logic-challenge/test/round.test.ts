import { describe, expect, it } from 'vitest';
import { dailyResult, shareText } from '../src/logic/daily.ts';
import { TOP_LEVEL } from '../src/logic/generator.ts';
import {
  DAILY_LEVELS,
  ROUND_LENGTH,
  answer,
  currentGrid,
  explain,
  gridAt,
  hintFor,
  isOver,
  levelAt,
  score,
  staircase,
  startDaily,
  startRound,
  summarize,
  useHint,
  whyWrong,
  type Round,
} from '../src/logic/round.ts';
import { SCORING_RULES, points, type Result } from '../src/logic/scoring.ts';

/** Plays a round, right or wrong as listed (hint: right after taking the hint). */
function play(round: Round, plan: readonly Result[]): Round {
  let r = round;
  for (const want of plan) {
    if (want === 'hint') r = useHint(r);
    const grid = currentGrid(r);
    const crossed = r.hinted ? hintFor(grid).crossed : [];
    const pick =
      want === 'wrong'
        ? grid.options.findIndex((_, i) => i !== grid.answer && !crossed.includes(i))
        : grid.answer;
    const done = answer(r, pick);
    if (!done) throw new Error('pick refused');
    r = done.round;
  }
  return r;
}

describe('the staircase', () => {
  it('climbs a level for each right answer until the first miss', () => {
    expect(staircase(Array(10).fill('right'))).toEqual([1, 2, 3, 4, 5, 6, 7, 7, 7, 7, 7]);
  });

  it('then climbs one level for two right in a row, and drops one for a miss', () => {
    const results: Result[] = [
      'right',
      'right',
      'right',
      'wrong',
      'right',
      'right',
      'right',
      'wrong',
      'hint',
      'right',
    ];
    expect(staircase(results)).toEqual([1, 2, 3, 4, 3, 3, 4, 4, 3, 3, 4]);
  });

  it('never goes below level 1 or above the top', () => {
    expect(staircase(['wrong', 'wrong'])).toEqual([1, 1, 1]);
    expect(Math.max(...staircase(Array(30).fill('right')))).toBe(TOP_LEVEL);
  });
});

describe('a round', () => {
  it('has ten grids on the staircase, the same for the same seed', () => {
    const round = startRound(42);
    expect(gridAt(round, 0)).toEqual(gridAt(startRound(42), 0));
    expect(gridAt(round, 0).level).toBe(1);
    const done = play(round, Array(ROUND_LENGTH).fill('right'));
    expect(isOver(done)).toBe(true);
    expect(done.results).toHaveLength(ROUND_LENGTH);
    expect(answer(done, 0)).toBeUndefined();
    expect(summarize(done)).toMatchObject({ score: 4900, right: 10, total: 10, topLevel: 7 });
  });

  it('scores each grid by its level, half after a hint, nothing for a miss', () => {
    const r = play(startRound(7), ['right', 'hint', 'wrong']);
    // Levels 1, 2, 3.
    expect(score(r)).toBe(100 + 100 + 0);
    expect(levelAt(r, 3)).toBe(2);
  });

  it('crosses off two pieces with the hint, which then cannot be picked', () => {
    const round = useHint(startRound(99));
    const grid = currentGrid(round);
    const hint = hintFor(grid);
    expect(hint.crossed).toHaveLength(2);
    expect(hint.crossed).not.toContain(grid.answer);
    expect(hint.text).toMatch(/\.$/);
    expect(answer(round, hint.crossed[0]!)).toBeUndefined();
    const done = answer(round, grid.answer);
    expect(done?.result).toBe('hint');
    expect(done?.round.hinted).toBe(false);
  });

  it('refuses picks that are not one of the four', () => {
    expect(answer(startRound(1), 4)).toBeUndefined();
    expect(answer(startRound(1), -1)).toBeUndefined();
    expect(answer(startRound(1), 1.5)).toBeUndefined();
  });

  it('finds the rules of a grid answered right, and none for a miss', () => {
    const round = startRound(5);
    const grid = currentGrid(round);
    const right = answer(round, grid.answer);
    expect(right?.found.length).toBeGreaterThan(0);
    expect(answer(round, (grid.answer + 1) % 4)?.found).toEqual([]);
  });

  it('explains a grid, and why a wrong piece breaks it', () => {
    const grid = gridAt(startRound(3), 0);
    expect(explain(grid)).toHaveLength(4);
    const wrong = (grid.answer + 1) % 4;
    const why = whyWrong(grid, wrong);
    expect(why?.has).not.toBe(why?.needs);
    expect(explain(grid)).toContain(why?.rule);
    expect(whyWrong(grid, grid.answer)).toBeUndefined();
  });
});

describe("today's grids", () => {
  it('are five grids at levels 3 to 7, the same for everyone that day', () => {
    const today = startDaily('2026-12-24');
    expect(DAILY_LEVELS).toEqual([3, 4, 5, 6, 7]);
    expect([0, 1, 2, 3, 4].map((i) => gridAt(today, i).level)).toEqual([3, 4, 5, 6, 7]);
    expect(gridAt(today, 4)).toEqual(gridAt(startDaily('2026-12-24'), 4));
    expect(gridAt(today, 0)).not.toEqual(gridAt(startDaily('2026-12-25'), 0));
  });

  it('keep their levels whatever happens', () => {
    const r = play(startDaily('2026-12-24'), ['wrong', 'wrong', 'right', 'hint', 'right']);
    expect(isOver(r)).toBe(true);
    expect(score(r)).toBe(0 + 0 + 500 + 300 + 700);
  });

  it('share as text, never showing a grid', () => {
    const r = play(startDaily('2026-12-24'), ['right', 'right', 'hint', 'right', 'wrong']);
    const result = dailyResult(r);
    expect(result).toEqual({
      day: '2026-12-24',
      score: 300 + 400 + 250 + 600,
      right: 4,
      total: 5,
      results: ['right', 'right', 'hint', 'right', 'wrong'],
    });
    expect(shareText(result!, 'https://play.tanpk.id.vn/games/puzzle/logic-challenge/')).toBe(
      'Logic Challenge, 24 Dec 2026: 4/5, 1,550 points\n🟦🟦🟨🟦⬜\nhttps://play.tanpk.id.vn/games/puzzle/logic-challenge/',
    );
    expect(dailyResult(startDaily('2026-12-24'))).toBeUndefined();
    expect(dailyResult(play(startRound(1), Array(10).fill('right')))).toBeUndefined();
  });
});

describe('the scoring rules on "How to play"', () => {
  it.each(SCORING_RULES.examples)('$case: $sum', ({ level, result, sum }) => {
    expect(sum.endsWith(`= ${points(level, result)}`)).toBe(true);
  });

  it('say the numbers the game uses', () => {
    expect(SCORING_RULES.lines.join(' ')).toContain('100 × the grid');
    expect(points(3, 'hint')).toBe(150);
    expect(points(3, 'wrong')).toBe(0);
  });
});
