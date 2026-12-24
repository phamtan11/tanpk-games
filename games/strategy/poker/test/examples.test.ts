import { describe, expect, it } from 'vitest';
import { CATEGORIES, compare, evaluate } from '../src/logic/evaluate.ts';
import { RANKING_EXAMPLES } from '../src/logic/examples.ts';

describe('the hand rankings in How to play', () => {
  it('shows every category once, strongest first', () => {
    expect(RANKING_EXAMPLES.map((e) => e.category)).toEqual([...CATEGORIES].reverse());
  });

  it('gives each category an example the evaluator agrees with', () => {
    for (const example of RANKING_EXAMPLES) {
      expect(example.cards).toHaveLength(5);
      expect(evaluate(example.cards).category).toBe(example.category);
    }
    const evaluations = RANKING_EXAMPLES.map((e) => evaluate(e.cards));
    for (let i = 1; i < evaluations.length; i++) {
      expect(compare(evaluations[i - 1]!, evaluations[i]!)).toBeGreaterThan(0);
    }
  });
});
