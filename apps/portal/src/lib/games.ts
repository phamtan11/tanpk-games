/**
 * Everything pages need to know about games, derived from the registry.
 * Pure functions, unit-tested in apps/portal/test.
 */
import type { CategoryId, GameManifest } from '@tanpk-games/platform';
import { registry, type RegistryEntry } from '../registry.ts';

/** How long a playable game counts as "New". */
export const NEW_FOR_DAYS = 30;

/** Playable games first, then workshop games; registry order within each group. */
export function shelfOrder(entries: readonly RegistryEntry[] = registry): GameManifest[] {
  const all = entries.map((e) => e.manifest);
  return [
    ...all.filter((m) => m.status === 'playable'),
    ...all.filter((m) => m.status === 'workshop'),
  ];
}

export function gamesIn(
  category: CategoryId,
  entries: readonly RegistryEntry[] = registry,
): GameManifest[] {
  return shelfOrder(entries).filter((m) => m.category === category);
}

export function featuredGame(
  entries: readonly RegistryEntry[] = registry,
): GameManifest | undefined {
  return entries.map((e) => e.manifest).find((m) => m.featured);
}

export function categoryUrl(category: CategoryId): string {
  return `/games/${category}/`;
}

export function detailUrl(game: Pick<GameManifest, 'category' | 'slug'>): string {
  return `/games/${game.category}/${game.slug}/`;
}

export function playUrl(game: Pick<GameManifest, 'category' | 'slug'>): string {
  return `${detailUrl(game)}play/`;
}

/** "5 min" for one sitting, "15 min a week" when the unit isn't a single sitting. */
export function playtimeLabel({ minutes, per }: GameManifest['playtime']): string {
  return per === 'round' || per === 'session' ? `${minutes} min` : `${minutes} min a ${per}`;
}

/** The difficulty filter's words. Manifests have their own, more specific labels. */
export function difficultyWord(level: 1 | 2 | 3): 'Easy' | 'Medium' | 'Hard' {
  return level === 1 ? 'Easy' : level === 2 ? 'Medium' : 'Hard';
}

/** Playtime filter buckets. */
export type Length = 'short' | 'long';
export function lengthOf(game: GameManifest): Length {
  return game.playtime.minutes < 10 ? 'short' : 'long';
}

export function isNew(game: GameManifest, now: Date = new Date()): boolean {
  if (game.status !== 'playable') return false;
  const released = Date.parse(`${game.releasedOn}T00:00:00Z`);
  return now.getTime() - released <= NEW_FOR_DAYS * 24 * 60 * 60 * 1000;
}

/** The label on a game's box, if any. "In the workshop" wins: it means "not playable yet". */
export function statusTag(
  game: GameManifest,
  now: Date = new Date(),
): 'In the workshop' | 'New' | undefined {
  if (game.status === 'workshop') return 'In the workshop';
  return isNew(game, now) ? 'New' : undefined;
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** "Five", as a sentence starts. Past ten, figures: "12". */
export const inWords = (n: number): string => WORDS[n] ?? String(n);

/** "1 game", "3 games". */
export function gameCount(n: number): string {
  return `${n} ${n === 1 ? 'game' : 'games'}`;
}

/** The line under "On the shelf": how many games are playable, in words. */
export function shelfSummary(games: readonly GameManifest[]): string {
  const playable = games.filter((m) => m.status === 'playable').length;
  if (playable === 0) return 'Nothing is playable yet. These games are in the workshop.';
  const noun = playable === 1 ? 'game' : 'games';
  const rest = playable < games.length ? ' The rest are still in the workshop.' : '';
  return `${inWords(playable)} ${noun} to play now.${rest}`;
}
