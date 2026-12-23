/**
 * The rules a grid follows, and how they're said (docs/logic-challenge-concept.md). A feature
 * either follows one rule, along every row or down every column, or is the same in every piece.
 */
import { SHAPES, SIZES, FILLS, type Feature } from './pieces.ts';

export type Along = 'row' | 'column';

export type Rule =
  | { readonly kind: 'same'; readonly feature: Feature; readonly along: Along }
  | {
      readonly kind: 'steps';
      readonly feature: Exclude<Feature, 'shape'>;
      readonly along: Along;
      readonly step: 1 | -1;
    }
  | {
      readonly kind: 'turns';
      readonly feature: Feature;
      readonly along: Along;
      /** The three values that take turns, smallest first. */
      readonly values: readonly [number, number, number];
    }
  | {
      readonly kind: 'adds';
      readonly feature: 'count';
      readonly along: Along;
      readonly op: 'plus' | 'minus';
    };

export type RuleKind = Rule['kind'];

/** A feature that follows no rule: the same in every piece. */
export interface Fixed {
  readonly feature: Feature;
  readonly value: number;
}

/** Each kind of rule, and the features it can apply to. */
export const KINDS_FOR: Readonly<Record<Feature, readonly RuleKind[]>> = {
  shape: ['same', 'turns'],
  count: ['same', 'steps', 'turns', 'adds'],
  size: ['same', 'steps', 'turns'],
  fill: ['same', 'steps', 'turns'],
};

/** The 13 rules to find: each kind of rule with each feature it can apply to. */
export const RULE_IDS = [
  'same-shape',
  'same-count',
  'same-size',
  'same-fill',
  'steps-count',
  'steps-size',
  'steps-fill',
  'turns-shape',
  'turns-count',
  'turns-size',
  'turns-fill',
  'plus-count',
  'minus-count',
] as const;
export type RuleId = (typeof RULE_IDS)[number];

export function ruleId(rule: Rule): RuleId {
  return (rule.kind === 'adds' ? `${rule.op}-count` : `${rule.kind}-${rule.feature}`) as RuleId;
}

/** Each rule's name in the collection of rules found. */
export const RULE_NAMES: Readonly<Record<RuleId, string>> = {
  'same-shape': 'Shape stays the same',
  'same-count': 'Number stays the same',
  'same-size': 'Size stays the same',
  'same-fill': 'Fill stays the same',
  'steps-count': 'Number steps up or down',
  'steps-size': 'Size grows or shrinks',
  'steps-fill': 'Fill fills up or empties',
  'turns-shape': 'Shapes take turns',
  'turns-count': 'Numbers take turns',
  'turns-size': 'Sizes take turns',
  'turns-fill': 'Fills take turns',
  'plus-count': 'Numbers add up',
  'minus-count': 'Numbers take away',
};

const NOUNS: Readonly<Record<Feature, string>> = {
  shape: 'the shape',
  count: 'the number of shapes',
  size: 'the size',
  fill: 'the fill',
};

const list3 = (items: readonly string[]): string => `${items[0]}, ${items[1]} and ${items[2]}`;

/** A rule in plain words, as the explanation after each grid says it. */
export function ruleText(rule: Rule): string {
  const along = rule.along === 'column' ? 'Down each column' : 'Along each row';
  switch (rule.kind) {
    case 'same':
      return `${along}, ${NOUNS[rule.feature]} stays the same.`;
    case 'steps':
      if (rule.feature === 'count') {
        return `${along}, the number of shapes goes ${rule.step > 0 ? 'up' : 'down'} by one.`;
      }
      if (rule.feature === 'size') {
        return `${along}, the shapes get ${rule.step > 0 ? 'bigger' : 'smaller'}.`;
      }
      return `${along}, the shapes ${rule.step > 0 ? 'fill up: empty, half, full' : 'empty out: full, half, empty'}.`;
    case 'turns': {
      // Values that take turns form a Latin square, so the rule holds both ways.
      const each = 'Each row and each column has';
      if (rule.feature === 'shape') {
        return `${each} one ${list3(rule.values.map((v) => SHAPES[v] ?? '?'))}.`;
      }
      if (rule.feature === 'count')
        return `${each} a piece with ${list3(rule.values.map(String))} shapes.`;
      if (rule.feature === 'size') return `${each} one ${list3(SIZES)} piece.`;
      return `${each} one ${list3(FILLS)} piece.`;
    }
    case 'adds': {
      const line = rule.along === 'column' ? 'column' : 'row';
      const last = rule.along === 'column' ? 'bottom' : 'last';
      const first = rule.along === 'column' ? 'top' : 'first';
      return rule.op === 'plus'
        ? `In each ${line}, the ${last} piece has as many shapes as the ${first} two together.`
        : `In each ${line}, the ${last} piece has the ${first} piece's shapes minus the middle one's.`;
    }
  }
}

/** A feature that's the same everywhere, in words. */
export function fixedText({ feature, value }: Fixed): string {
  if (feature === 'shape') return `Every piece is made of ${SHAPES[value] ?? '?'}s.`;
  if (feature === 'count') return `Every piece has ${value} shape${value === 1 ? '' : 's'}.`;
  if (feature === 'size') return `Every shape is ${SIZES[value] ?? '?'}.`;
  return `Every shape is ${FILLS[value] ?? '?'}.`;
}
