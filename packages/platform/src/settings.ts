/**
 * Player settings, shared by every game: key `tanpk-play:settings`.
 *
 * Only the settings the player has changed are stored. Everything else comes from the
 * defaults, so reduced motion keeps following the system until the player picks a side.
 */
import { KEY_PREFIX, isRecord, readJson, writeJson, type KeyValueStore } from './store.ts';
import type { PlayerSettings } from './types.ts';

export const SETTINGS_KEY = `${KEY_PREFIX}settings`;

export interface SettingsStore {
  get(): PlayerSettings;
  /** Saves the changed settings and notifies listeners. */
  set(changes: Partial<PlayerSettings>): PlayerSettings;
  subscribe(listener: (settings: PlayerSettings) => void): () => void;
}

export function defaultSettings(prefersReducedMotion: boolean): PlayerSettings {
  return { sound: true, reducedMotion: prefersReducedMotion, hintLanguage: 'vi' };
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
  return changes;
}

export function createSettings(
  store: KeyValueStore,
  { prefersReducedMotion = false }: { prefersReducedMotion?: boolean } = {},
): SettingsStore {
  const defaults = defaultSettings(prefersReducedMotion);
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
