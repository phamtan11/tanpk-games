import { describe, expect, it } from 'vitest';
import { describe as say, valueText, type Piece } from '../src/logic/pieces.ts';
import {
  RULE_IDS,
  RULE_NAMES,
  fixedText,
  ruleId,
  ruleText,
  type Rule,
} from '../src/logic/rules.ts';

describe('pieces in words', () => {
  it('names a piece by all four features', () => {
    const piece: Piece = { shape: 2, count: 2, size: 0, fill: 1 };
    expect(say(piece)).toBe('2 small half-filled triangles');
    expect(say({ shape: 3, count: 1, size: 2, fill: 2 })).toBe('1 large filled hexagon');
  });

  it('names one feature of a piece', () => {
    expect(valueText('shape', 0)).toBe('circles');
    expect(valueText('count', 1)).toBe('1 shape');
    expect(valueText('count', 3)).toBe('3 shapes');
    expect(valueText('size', 1)).toBe('medium shapes');
    expect(valueText('fill', 0)).toBe('empty shapes');
  });
});

describe('rules in words', () => {
  const cases: [Rule, string][] = [
    [{ kind: 'same', feature: 'shape', along: 'row' }, 'Along each row, the shape stays the same.'],
    [
      { kind: 'same', feature: 'count', along: 'column' },
      'Down each column, the number of shapes stays the same.',
    ],
    [
      { kind: 'steps', feature: 'count', along: 'row', step: 1 },
      'Along each row, the number of shapes goes up by one.',
    ],
    [
      { kind: 'steps', feature: 'count', along: 'row', step: -1 },
      'Along each row, the number of shapes goes down by one.',
    ],
    [
      { kind: 'steps', feature: 'size', along: 'column', step: 1 },
      'Down each column, the shapes get bigger.',
    ],
    [
      { kind: 'steps', feature: 'size', along: 'row', step: -1 },
      'Along each row, the shapes get smaller.',
    ],
    [
      { kind: 'steps', feature: 'fill', along: 'row', step: 1 },
      'Along each row, the shapes fill up: empty, half, full.',
    ],
    [
      { kind: 'steps', feature: 'fill', along: 'row', step: -1 },
      'Along each row, the shapes empty out: full, half, empty.',
    ],
    [
      { kind: 'turns', feature: 'shape', along: 'row', values: [0, 1, 3] },
      'Each row and each column has one circle, square and hexagon.',
    ],
    [
      { kind: 'turns', feature: 'count', along: 'row', values: [1, 2, 4] },
      'Each row and each column has a piece with 1, 2 and 4 shapes.',
    ],
    [
      { kind: 'turns', feature: 'size', along: 'row', values: [0, 1, 2] },
      'Each row and each column has one small, medium and large piece.',
    ],
    [
      { kind: 'turns', feature: 'fill', along: 'row', values: [0, 1, 2] },
      'Each row and each column has one empty, half-filled and filled piece.',
    ],
    [
      { kind: 'adds', feature: 'count', along: 'row', op: 'plus' },
      'In each row, the last piece has as many shapes as the first two together.',
    ],
    [
      { kind: 'adds', feature: 'count', along: 'column', op: 'minus' },
      "In each column, the bottom piece has the top piece's shapes minus the middle one's.",
    ],
  ];
  it.each(cases)('says %o', (rule, text) => {
    expect(ruleText(rule)).toBe(text);
  });

  it('says the features that never change', () => {
    expect(fixedText({ feature: 'shape', value: 1 })).toBe('Every piece is made of squares.');
    expect(fixedText({ feature: 'count', value: 1 })).toBe('Every piece has 1 shape.');
    expect(fixedText({ feature: 'count', value: 3 })).toBe('Every piece has 3 shapes.');
    expect(fixedText({ feature: 'size', value: 2 })).toBe('Every shape is large.');
    expect(fixedText({ feature: 'fill', value: 0 })).toBe('Every shape is empty.');
  });

  it('names each of the 13 rules to find', () => {
    expect(RULE_IDS).toHaveLength(13);
    for (const id of RULE_IDS) expect(RULE_NAMES[id]).toMatch(/^[A-Z][a-z ]+$/);
    expect(ruleId({ kind: 'adds', feature: 'count', along: 'row', op: 'minus' })).toBe(
      'minus-count',
    );
    expect(ruleId({ kind: 'turns', feature: 'fill', along: 'row', values: [0, 1, 2] })).toBe(
      'turns-fill',
    );
  });
});
