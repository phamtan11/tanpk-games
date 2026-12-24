/** Words the screens share. */
import type { Speed } from '../logic/save.ts';
import type { Difficulty } from '../logic/session.ts';

export const fmt = (n: number): string => n.toLocaleString('en');

/** "+510", "−80", "0". */
export const signed = (n: number): string => (n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(-n)}` : '0');

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  easy: 'Easy',
  normal: 'Normal',
  hard: 'Hard',
};

export const DIFFICULTY_HINTS: Record<Difficulty, string> = {
  easy: 'They play by feel, never bluff, and make mistakes.',
  normal: 'They weigh their chances against the price, and bluff now and then.',
  hard: 'They also read how you bet, and hide their strong hands.',
};

export const SPEED_NAMES: Record<Speed, string> = { normal: 'Normal', fast: 'Fast' };

export const SPEED_HINTS: Record<Speed, string> = {
  normal: 'Each opponent takes about a second.',
  fast: 'Opponents act at once, and the actions until your turn are read together.',
};

export const STYLE_NAMES = {
  conservative: 'Conservative',
  aggressive: 'Aggressive',
  casual: 'Casual',
  strategic: 'Strategic',
} as const;
