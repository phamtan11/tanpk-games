/**
 * The contract between the portal and every game.
 * See docs/technical-architecture.md, section 4.
 */

export type CategoryId = 'management' | 'puzzle' | 'english' | 'strategy' | 'mindfulness';

/** The languages a game can be played in. The portal around the games is English. */
export type Language = 'en' | 'vi';

export interface GameManifest {
  /** Permanent and unique. Also the storage namespace. Never rename. */
  id: string;
  category: CategoryId;
  /** URL segment under /games/{category}/. Usually the same as id. */
  slug: string;
  title: string;
  /** One sentence a player would understand. */
  pitch: string;
  /**
   * Set for a game played in a language other than the portal's English: the play page and its
   * shell take that language, and show this pitch while the game loads.
   */
  language?: { code: 'vi'; pitch: string };
  /**
   * Set for a game with two languages, which the player switches with `PlayerSettings.language`:
   * the pitch in Vietnamese, next to the English one above. The play page's shell follows the
   * switch. A game has `language` or `translations`, never both.
   */
  translations?: { vi: { pitch: string } };
  status: 'playable' | 'workshop';
  difficulty: { level: 1 | 2 | 3; label: string };
  /** "round" and "session" read as "5 min"; the others add the unit: "15 min a week". */
  playtime: { minutes: number; per: 'round' | 'session' | 'week' | 'grid' | 'meeting' };
  tech: 'dom' | 'canvas' | 'phaser' | '3d';
  /**
   * The colours of the play page around the game: its bar, loading card and pause menu. Paper
   * unless given. "night" is dark and quiet, for a game whose picture paper would glare beside.
   */
  shell?: 'night';
  /** Up to three short lines for the detail page. */
  howToPlay: string[];
  /** Learning goals shown on the detail page. */
  learns?: string[];
  /** ISO date (YYYY-MM-DD). Drives the "New" tag and "recently added". */
  releasedOn: string;
  featured?: boolean;
  /**
   * Box art: SVG markup, inlined by the portal so its shapes overprint the box's tint.
   * viewBox 0 0 800 250, at most two inks plus navy, under 4 KB. The portal crops it to
   * each box's shape, so keep the subject in the middle.
   * No style="" attributes (the CSP blocks them): give shapes class="overprint" to multiply,
   * and use fill values like var(--pink) so the art follows the tokens.
   */
  art: string;
  /** Bump when the saved data shape changes, and add a migration. */
  storageVersion: number;
}

export interface PlayerSettings {
  sound: boolean;
  /** Follows the system setting until the player changes it. */
  reducedMotion: boolean;
  hintLanguage: 'vi' | 'none';
  /**
   * The language of the games that have two (`GameManifest.translations`). Follows the browser
   * until the player picks one.
   */
  language: Language;
}

export interface GameResult {
  /** Higher is better. Omit for games without a score. */
  score?: number;
  completed: boolean;
  /** Short human summary for the shelf, e.g. "8 of 10" or "Ending: The team that trusts you". */
  summary: string;
  /** The language `summary` is written in, for a game with two. */
  language?: Language;
}

/** A game's saved data, namespaced to its id and versioned with `storageVersion`. */
export interface GameStorage<T = unknown> {
  /** The saved data, migrated to the current version, or undefined if there is none. */
  load(): T | undefined;
  /** Never throws. If the browser can't store it, the data is kept for this visit only. */
  save(data: T): void;
  clear(): void;
}

/**
 * Upgrades saved data from an older `storageVersion`. Return the data in the current shape.
 * Throw if it can't be upgraded: the old data is then backed up and the game starts fresh.
 */
export type Migrate = (fromVersion: number, data: unknown) => unknown;

export interface GameContext<T = unknown> {
  storage: GameStorage<T>;
  getSettings(): PlayerSettings;
  /** Calls the listener after every change. Returns a function that stops listening. */
  onSettingsChange(listener: (settings: PlayerSettings) => void): () => void;
  /**
   * Changes the player's settings, for a switch that belongs in the game (Vocabulary Challenge's
   * Vietnamese meanings). They're saved for every game, and the shell's own switches follow.
   */
  updateSettings(changes: Partial<PlayerSettings>): void;
  /**
   * Opens the pause menu, as the Pause button does: for a game that takes the keyboard or the
   * mouse for itself, where the player reaches for Escape. The shell then calls the game's own
   * `pause()`. Does nothing if the game is already paused.
   */
  pause(): void;
  /** Leave the game and return to its detail page. */
  exit(): void;
  /** The full address of the game's detail page: the one to share, as play pages aren't indexed. */
  shareUrl: string;
  /** Update the player's shelf summary on this device. */
  report(result: GameResult): void;
}

export interface GameHandle {
  /**
   * Stop timers and sound, and save. The shell calls it when the player pauses, when the tab
   * is hidden, and when the page is being left, so this is where a game saves its state.
   */
  pause(): void;
  resume(): void;
  /** Remove listeners and DOM. The game won't be used again. */
  destroy(): void;
}

export type MountGame = (el: HTMLElement, ctx: GameContext) => GameHandle | Promise<GameHandle>;

/** What a game's `game.ts` exports. The play page loads it on demand. */
export interface GameModule {
  mount: MountGame;
  /** Needed once `storageVersion` is above 1. */
  migrate?: Migrate;
}

/** One game's line on the player's shelf. */
export interface ShelfEntry {
  /** ISO date and time of the last session. */
  lastPlayed: string;
  /** How many times the player finished a round, a week or a grid. */
  completions: number;
  best?: number;
  /** The summary of the last reported result. */
  lastResult?: string;
  /** The language of `lastResult`, when the game said. */
  lastResultLanguage?: Language;
}
