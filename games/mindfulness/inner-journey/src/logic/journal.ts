/**
 * What the save keeps of sitting down: each session, and the answers a player chose to keep. The
 * limits are for writing. Nothing that's already there is ever cut (save.ts).
 */
import type { LeafWord, ReflectionSource } from '../content/ids.ts';
import { MAX_SESSIONS, type Reflection, type SaveData, type Sitting } from './save.ts';

/** The longest text, in the units a text box counts in. */
export const MAX_TEXT = 500;
/** How many answers there's room for. Then the player says which ones go, never the game. */
export const MAX_REFLECTIONS = 200;

export const withSitting = (save: SaveData, sitting: Sitting): SaveData => ({
  ...save,
  sessions: [...save.sessions, sitting].slice(-MAX_SESSIONS),
});

export const isFull = ({ reflections }: SaveData): boolean => reflections.length >= MAX_REFLECTIONS;

/** Text that's worth keeping: composed letters, no empty ends, and no longer than there's room for. */
export const tidy = (text: string): string => text.normalize('NFC').trim().slice(0, MAX_TEXT);

/** As much of a text as can be read in passing, in whole words. */
export function glimpse(text: string, most = 160): string {
  const line = text.replace(/\s+/gu, ' ').trim();
  if (line.length <= most) return line;
  const cut = line.slice(0, most);
  // One word that long is cut where it is, but never in the middle of a letter.
  const words = cut.includes(' ')
    ? cut.slice(0, cut.lastIndexOf(' '))
    : [...cut].slice(0, -1).join('');
  return `${words.replace(/[\s.,;:…–-]+$/u, '')}…`;
}

/** The save without this answer. */
export const withoutReflection = (save: SaveData, gone: string): SaveData => ({
  ...save,
  reflections: save.reflections.filter(({ id }) => id !== gone),
});

/** The newest first. Two of the same moment stay in the order they were written. */
export const newest = <T extends { readonly on: string }>(all: readonly T[]): T[] =>
  [...all].sort((a, b) => Date.parse(b.on) - Date.parse(a.on));

/** A walk that's shorter than this isn't written down, in seconds: somebody only looked in. */
export const STROLL = 60;

/** One time on the river: from Begin or Continue until the player goes. */
export interface Stroll {
  readonly on: string;
  /** Spent walking. A pause, a menu and a meditation don't count. */
  readonly seconds: number;
}

/** A walk that begins now. */
export const setOut = (now = new Date()): Stroll => ({ on: now.toISOString(), seconds: 0 });

export const strollOf = ({ on, seconds }: Stroll): Sitting | undefined =>
  seconds < STROLL ? undefined : { kind: 'walk', on, seconds: Math.floor(seconds) };

export interface Answer {
  readonly from: ReflectionSource;
  readonly word?: LeafWord | undefined;
  readonly text: string;
}

/** The save with this answer in it. Unchanged if there's nothing written, or no room. */
export function withReflection(
  save: SaveData,
  { from, word, text }: Answer,
  now = new Date(),
): SaveData {
  const kept = tidy(text);
  if (!kept || isFull(save)) return save;
  const taken = new Set(save.reflections.map(({ id }) => id));
  const wanted = `r${now.getTime().toString(36)}`;
  let id = wanted;
  for (let n = 2; taken.has(id); n += 1) id = `${wanted}-${n}`;
  const reflection: Reflection = {
    id,
    on: now.toISOString(),
    from,
    ...(word ? { word } : {}),
    text: kept,
  };
  return { ...save, reflections: [...save.reflections, reflection] };
}
