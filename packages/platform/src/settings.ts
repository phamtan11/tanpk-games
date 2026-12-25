/**
 * Player settings, shared by every game: key `tanpk-play:settings`.
 *
 * Only the settings the player has changed are stored. Everything else comes from the
 * defaults, so reduced motion keeps following the system, and the language the browser, until
 * the player picks.
 */
import { KEY_PREFIX, isRecord, readJson, writeJson, type KeyValueStore } from './store.ts';
import type { Language, PlayerSettings } from './types.ts';

export const SETTINGS_KEY = `${KEY_PREFIX}settings`;

export interface SettingsStore {
  get(): PlayerSettings;
  /** Saves the changed settings and notifies listeners. */
  set(changes: Partial<PlayerSettings>): PlayerSettings;
  subscribe(listener: (settings: PlayerSettings) => void): () => void;
}

/** What the browser says about the player. */
export interface SystemPreferences {
  prefersReducedMotion?: boolean;
  /** `navigator.languages`: the player's languages, the most wanted first. */
  languages?: readonly string[];
}

const LANGUAGES: readonly Language[] = ['en', 'vi'];

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.some((language) => language === value);

/** The first of the player's languages that games have ("vi-VN" is Vietnamese), or English. */
export function preferredLanguage(languages: readonly string[]): Language {
  for (const tag of languages) {
    const language = tag.toLowerCase().split('-')[0];
    if (isLanguage(language)) return language;
  }
  return 'en';
}

export function defaultSettings({
  prefersReducedMotion = false,
  languages = [],
}: SystemPreferences = {}): PlayerSettings {
  return {
    sound: true,
    reducedMotion: prefersReducedMotion,
    hintLanguage: 'vi',
    language: preferredLanguage(languages),
  };
}

/** Keeps only known settings with the right types, so a hand-edited value can't break a game. */
function validChanges(value: unknown): Partial<PlayerSettings> {
  if (!isRecord(value)) return {};
  const changes: Partial<PlayerSettings> = {};
  if (typeof value.sound === 'boolean') changes.sound = value.sound;
  if (typeof value.reducedMotion === 'boolean') changes.reducedMotion = value.reducedMotion;
  if (value.hintLanguage === 'vi' || value.hintLanguage === 'none') {
    changes.hintLanguage = value.hintLanguage;
  }
  if (isLanguage(value.language)) changes.language = value.language;
  return changes;
}

export function createSettings(
  store: KeyValueStore,
  preferences: SystemPreferences = {},
): SettingsStore {
  const defaults = defaultSettings(preferences);
  let changed = validChanges(readJson(store, SETTINGS_KEY));
  const listeners = new Set<(settings: PlayerSettings) => void>();
  const current = (): PlayerSettings => ({ ...defaults, ...changed });

  return {
    get: current,
    set(changes) {
      changed = { ...changed, ...validChanges(changes) };
      writeJson(store, SETTINGS_KEY, changed);
      const settings = current();
      for (const listener of listeners) listener(settings);
      return settings;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
