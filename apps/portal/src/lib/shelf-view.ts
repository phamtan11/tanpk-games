/**
 * How Your shelf shows the saved summary (tanpk-play:shelf), and what it says when progress is
 * exported or imported. Pure functions, unit-tested in apps/portal/test/shelf-view.test.ts;
 * scripts/shelf-page.ts uses them in the browser.
 */
import type { BackupProblem, ShelfEntry } from '@tanpk-games/platform';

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

/** "Vocabulary Challenge and Engineering Manager Simulator". */
export function listOf(titles: readonly string[]): string {
  return new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(titles);
}

/** What the status line says when a file can't be imported. */
export const IMPORT_PROBLEMS: Record<BackupProblem | 'unreadable', string> = {
  'too-big': 'That file is too big to be a TANPK Play progress file.',
  'not-a-backup':
    "That file isn't a TANPK Play progress file. Choose a file you exported from Your shelf.",
  'too-new':
    'That file comes from a newer version of TANPK Play. Reload this page, then try again.',
  empty: 'That progress file has no progress in it.',
  unreadable: "That file couldn't be read. Try again.",
};

export const NOTHING_TO_EXPORT =
  "There's nothing to export yet. Your progress is saved here once you play a game.";

const progressIn = (titles: readonly string[]) =>
  titles.length > 0 ? `your progress in ${listOf(titles)}` : 'your progress';

export function exportedText(titles: readonly string[], fileName: string): string {
  return `Exported ${progressIn(titles)} to ${fileName}.`;
}

/** The question before an import replaces anything. */
export function importQuestion(
  titles: readonly string[],
  exportedAt: string,
  replacing: boolean,
): string {
  const file = `This file has ${progressIn(titles)}, exported on ${dateFormat.format(new Date(exportedAt))}.`;
  return replacing ? `${file} Importing it replaces the progress in this browser.` : file;
}

export function importedText(saved: boolean): string {
  return saved
    ? 'Imported. Your shelf now shows the progress from the file.'
    : "Imported for this visit only: this browser can't save it.";
}
