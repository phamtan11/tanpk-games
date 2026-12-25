import { describe, expect, it, vi } from 'vitest';
import {
  SETTINGS_KEY,
  createSettings,
  defaultSettings,
  isLanguage,
  preferredLanguage,
} from '../src/settings.ts';
import { memoryStore } from '../src/store.ts';

describe('createSettings', () => {
  it('starts from the defaults, with motion and language following the system', () => {
    expect(createSettings(memoryStore()).get()).toEqual({
      sound: true,
      reducedMotion: false,
      hintLanguage: 'vi',
      language: 'en',
    });
    const system = { prefersReducedMotion: true, languages: ['vi-VN', 'en-US'] };
    expect(createSettings(memoryStore(), system).get()).toMatchObject({
      reducedMotion: true,
      language: 'vi',
    });
    expect(defaultSettings(system)).toMatchObject({ reducedMotion: true, language: 'vi' });
    expect(defaultSettings()).toMatchObject({ reducedMotion: false, language: 'en' });
  });

  it('keeps the language the player picked, whatever the browser says', () => {
    const store = memoryStore();
    createSettings(store, { languages: ['vi'] }).set({ language: 'en' });
    expect(createSettings(store, { languages: ['vi'] }).get().language).toBe('en');
    expect(JSON.parse(store.get(SETTINGS_KEY) ?? '')).toEqual({ language: 'en' });
  });

  it('saves only what the player changed, and notifies listeners', () => {
    const store = memoryStore();
    const settings = createSettings(store);
    const listener = vi.fn();
    const stop = settings.subscribe(listener);

    settings.set({ sound: false });
    expect(listener).toHaveBeenCalledWith({
      sound: false,
      reducedMotion: false,
      hintLanguage: 'vi',
      language: 'en',
    });
    expect(JSON.parse(store.get(SETTINGS_KEY) ?? '')).toEqual({ sound: false });

    stop();
    settings.set({ hintLanguage: 'none' });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('reads saved changes back, still following the system for the rest', () => {
    const store = memoryStore();
    createSettings(store).set({ sound: false });
    const later = createSettings(store, { prefersReducedMotion: true });
    expect(later.get()).toEqual({
      sound: false,
      reducedMotion: true,
      hintLanguage: 'vi',
      language: 'en',
    });
  });

  it('ignores unknown and invalid values', () => {
    const store = memoryStore();
    store.set(
      SETTINGS_KEY,
      JSON.stringify({
        sound: 'loud',
        reducedMotion: true,
        hintLanguage: 'fr',
        language: 'fr',
        extra: 1,
      }),
    );
    const settings = createSettings(store);
    expect(settings.get()).toEqual({
      sound: true,
      reducedMotion: true,
      hintLanguage: 'vi',
      language: 'en',
    });
    settings.set({ hintLanguage: 'de' as never });
    expect(settings.get().hintLanguage).toBe('vi');
    settings.set({ hintLanguage: 'none' });
    expect(settings.get().hintLanguage).toBe('none');
  });

  it('ignores saved settings that are not an object', () => {
    const store = memoryStore();
    store.set(SETTINGS_KEY, '[1,2]');
    expect(createSettings(store).get().sound).toBe(true);
  });
});

describe('preferredLanguage', () => {
  it('takes the first of the browser’s languages that games have', () => {
    expect(preferredLanguage(['vi'])).toBe('vi');
    expect(preferredLanguage(['vi-VN', 'en-US', 'en'])).toBe('vi');
    expect(preferredLanguage(['en-GB', 'vi'])).toBe('en');
    expect(preferredLanguage(['fr-FR', 'VI-vn', 'en'])).toBe('vi');
  });

  it('is English when the browser has neither, or says nothing', () => {
    expect(preferredLanguage(['fr', 'de'])).toBe('en');
    // Not Vietnamese: "vie" isn't a tag browsers use, and "vic" is another language.
    expect(preferredLanguage(['vic'])).toBe('en');
    expect(preferredLanguage([])).toBe('en');
  });

  it('knows a language from anything else', () => {
    expect(['en', 'vi', 'fr', '', undefined, 1].map(isLanguage)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
  });
});
