/**
 * The contract between the portal and every game.
 * See docs/technical-architecture.md, section 4.
 */

export type CategoryId = 'management' | 'puzzle' | 'english' | 'strategy';

export interface GameManifest {
  /** Permanent and unique. Also the storage namespace. Never rename. */
  id: string;
  category: CategoryId;
  /** URL segment under /games/{category}/. Usually the same as id. */
  slug: string;
  title: string;
  /** One sentence a player would understand. */
  pitch: string;
  status: 'playable' | 'workshop';
  difficulty: { level: 1 | 2 | 3; label: string };
  /** "round" and "session" read as "5 min"; the others add the unit: "15 min a week". */
  playtime: { minutes: number; per: 'round' | 'session' | 'week' | 'grid' | 'meeting' };
  tech: 'dom' | 'canvas' | 'phaser';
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
  reducedMotion: boolean;
  hintLanguage: 'vi' | 'none';
}

export interface GameResult {
  /** Higher is better. Omit for games without a score. */
  score?: number;
  completed: boolean;
  /** Short human summary for the shelf, e.g. "8 of 10" or "Ending: The team that trusts you". */
  summary: string;
}

export interface GameStorage {
  load<T>(): T | undefined;
  save<T>(data: T): void;
  clear(): void;
}

export interface GameContext {
  storage: GameStorage;
  getSettings(): PlayerSettings;
  onSettingsChange(listener: (settings: PlayerSettings) => void): () => void;
  /** Leave the game and return to its detail page. */
  exit(): void;
  /** Update the player's shelf summary on this device. */
  report(result: GameResult): void;
}

export interface GameHandle {
  pause(): void;
  resume(): void;
  destroy(): void;
}

export type MountGame = (el: HTMLElement, ctx: GameContext) => GameHandle | Promise<GameHandle>;
