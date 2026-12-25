import type { Language } from '@tanpk-games/platform';
import { en, type Texts } from './en.ts';
import { vi } from './vi.ts';

const TEXTS: Record<Language, Texts> = { en, vi };

/** The game's words in the player's language. */
export const texts = (language: Language): Texts => TEXTS[language];

/** The languages to choose from, each by its own name. */
export const LANGUAGE_NAMES: readonly { readonly id: Language; readonly name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'vi', name: 'Tiếng Việt' },
];

export type { Texts };
