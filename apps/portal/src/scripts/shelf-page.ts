/**
 * Your shelf's script. It shows the games the player has opened (from tanpk-play:shelf), and
 * moves all progress to and from a file (platform/backup.ts), so a player can keep a copy or
 * carry on in another browser without an account. The markup is in pages/shelf.astro.
 */
import {
  KEY_PREFIX,
  MAX_BACKUP_SIZE,
  backupFileName,
  backupGames,
  browserStore,
  createBackup,
  hasProgress,
  isProgressKey,
  parseBackup,
  readShelf,
  restoreBackup,
  type Backup,
} from '@tanpk-games/platform';
import {
  IMPORT_PROBLEMS,
  NOTHING_TO_EXPORT,
  actionLabel,
  bestLabel,
  completionsLabel,
  exportedText,
  importQuestion,
  importedText,
  lastPlayedLabel,
  shelfRows,
} from '../lib/shelf-view.ts';

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Your shelf has no ${selector}`);
  return element;
}

/** Saves text as a file in the player's downloads. */
function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers only start the download after the click has returned.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function startShelfPage(): void {
  const store = browserStore();
  const list = find<HTMLElement>('[data-shelf-list]');
  const note = find<HTMLElement>('[data-shelf-note]');
  const empty = find<HTMLElement>('[data-shelf-empty]');
  const items = new Map(
    [...document.querySelectorAll<HTMLElement>('[data-shelf-game]')].map((item) => [
      item.dataset.shelfGame ?? '',
      item,
    ]),
  );

  const exportButton = find<HTMLButtonElement>('[data-export]');
  const importButton = find<HTMLButtonElement>('[data-import]');
  const fileInput = find<HTMLInputElement>('[data-import-file]');
  const status = find<HTMLElement>('[data-move-status]');
  const confirm = find<HTMLElement>('[data-import-confirm]');
  const question = find<HTMLElement>('[data-import-question]');
  const yes = find<HTMLButtonElement>('[data-import-yes]');
  const no = find<HTMLButtonElement>('[data-import-no]');

  /** Shows a line for each game the player has opened, most recent first. */
  function render(): void {
    const rows = shelfRows(readShelf(store), [...items.keys()]);
    for (const item of items.values()) item.hidden = true;
    for (const [id, entry] of rows) {
      const item = items.get(id);
      if (!item) continue;
      const field = (name: string, text: string | undefined) => {
        const target = item.querySelector(`[data-field="${name}"]`);
        if (target && text !== undefined) target.textContent = text;
        const row = item.querySelector<HTMLElement>(`[data-row="${name}"]`);
        if (row) row.hidden = text === undefined;
      };
      field('lastPlayed', lastPlayedLabel(entry.lastPlayed));
      field('completions', completionsLabel(entry.completions));
      field('best', entry.best === undefined ? undefined : bestLabel(entry.best));
      field('lastResult', entry.lastResult);
      // For screen readers: a game with two languages reports in the one that was on.
      if (entry.lastResultLanguage) {
        item
          .querySelector('[data-field="lastResult"]')
          ?.setAttribute('lang', entry.lastResultLanguage);
      }
      field('action', actionLabel(entry));
      item.hidden = false;
      list.append(item);
    }
    list.hidden = rows.length === 0;
    note.hidden = rows.length === 0;
    empty.hidden = rows.length > 0;
  }

  /** The titles of the games a backup has progress for, leaving out games no longer here. */
  const titlesOf = (backup: Backup) =>
    backupGames(backup).flatMap((id) => {
      const title = items.get(id)?.dataset.shelfTitle;
      return title ? [title] : [];
    });

  const say = (text: string) => {
    status.textContent = text;
  };

  let pending: Backup | undefined;

  const closeQuestion = () => {
    pending = undefined;
    confirm.hidden = true;
    importButton.focus();
  };

  exportButton.addEventListener('click', () => {
    const backup = createBackup(store);
    if (!hasProgress(backup)) {
      say(NOTHING_TO_EXPORT);
      return;
    }
    const name = backupFileName();
    download(name, `${JSON.stringify(backup, null, 2)}\n`);
    say(exportedText(titlesOf(backup), name));
  });

  importButton.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    // Cleared, so that picking the same file again still counts as a change.
    fileInput.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_SIZE) {
      say(IMPORT_PROBLEMS['too-big']);
      return;
    }
    file.text().then(
      (text) => {
        const parsed = parseBackup(text);
        if (!parsed.ok) {
          say(IMPORT_PROBLEMS[parsed.problem]);
          return;
        }
        pending = parsed.backup;
        const replacing = store.keys(KEY_PREFIX).some(isProgressKey);
        question.textContent = importQuestion(titlesOf(pending), pending.exportedAt, replacing);
        yes.textContent = replacing ? 'Replace my progress' : 'Import progress';
        say('');
        confirm.hidden = false;
        question.focus();
      },
      () => say(IMPORT_PROBLEMS.unreadable),
    );
  });

  yes.addEventListener('click', () => {
    if (!pending) return;
    const saved = restoreBackup(store, pending);
    closeQuestion();
    render();
    say(importedText(saved));
  });

  no.addEventListener('click', () => {
    closeQuestion();
    say('');
  });

  confirm.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closeQuestion();
    say('');
  });

  render();
  // The page now knows what to show: see the styles in pages/shelf.astro.
  document.documentElement.dataset.shelf = 'ready';
}
