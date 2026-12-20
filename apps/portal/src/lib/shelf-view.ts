/**
 * How Your shelf shows the saved summary (tanpk-play:shelf). Pure functions, unit-tested in
 * apps/portal/test/shelf-view.test.ts; pages/shelf.astro's script uses them in the browser.
 */
import type { ShelfEntry } from '@tanpk-games/platform';

const DAY_MS = 24 * 60 * 60 * 1000;
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const numberFormat = new Intl.NumberFormat('en-GB');

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** "Today", "Yesterday" or "18 Dec 2026", in the player's time zone. */
export function lastPlayedLabel(iso: string, now: Date = new Date()): string {
  const played = new Date(iso);
  const days = Math.round((startOfDay(now) - startOfDay(played)) / DAY_MS);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return dateFormat.format(played);
}

/** How many times the player finished: "Not yet", "Once", "Twice", "3 times". */
export function completionsLabel(completions: number): string {
  if (completions <= 0) return 'Not yet';
  if (completions === 1) return 'Once';
  if (completions === 2) return 'Twice';
  return `${numberFormat.format(completions)} times`;
}

export function bestLabel(best: number): string {
  return numberFormat.format(best);
}

/** The play button: back into a game the player hasn't finished, or another go. */
export function actionLabel(entry: ShelfEntry): 'Continue' | 'Play again' {
  return entry.completions > 0 ? 'Play again' : 'Continue';
}

/** The games to show, most recently played first. Games the portal no longer has are skipped. */
export function shelfRows(
  shelf: Record<string, ShelfEntry>,
  knownIds: readonly string[],
): [string, ShelfEntry][] {
  return Object.entries(shelf)
    .filter(([id]) => knownIds.includes(id))
    .sort(([, a], [, b]) => b.lastPlayed.localeCompare(a.lastPlayed));
}
