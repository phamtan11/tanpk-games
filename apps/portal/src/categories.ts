import type { CategoryId } from '@tanpk-games/platform';

/** The four category shapes. Overprinted together they make the logo. */
export type ShapeKind = 'square' | 'circle' | 'triangle' | 'hexagon';

/** Category inks. Fills only, never text on paper (docs/visual-design-system.md). */
export type Ink = 'blue' | 'pink' | 'green' | 'orange';

export interface Category {
  id: CategoryId;
  name: string;
  /** One line: why you'd pick this kind of game. */
  promise: string;
  shape: ShapeKind;
  ink: Ink;
}

/** In display order: the category tiles, filters and footers all follow it. */
export const categories: readonly Category[] = [
  {
    id: 'management',
    name: 'Management & Leadership',
    promise: 'Make the call in situations real teams face.',
    shape: 'hexagon',
    ink: 'orange',
  },
  {
    id: 'puzzle',
    name: 'Puzzle & Logic',
    promise: 'Simple rules, hard to put down.',
    shape: 'square',
    ink: 'blue',
  },
  {
    id: 'english',
    name: 'English',
    promise: 'Words and phrases for work, learned by using them.',
    shape: 'circle',
    ink: 'pink',
  },
  {
    id: 'strategy',
    name: 'Strategy & Simulation',
    promise: 'Plan with too little time and too many options.',
    shape: 'triangle',
    ink: 'green',
  },
];

export function getCategory(id: CategoryId): Category {
  const category = categories.find((c) => c.id === id);
  if (!category) throw new Error(`Unknown category: ${id}`);
  return category;
}
