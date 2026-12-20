import { describe, expect, it, vi } from 'vitest';
import { SETTINGS_KEY, createSettings, defaultSettings } from '../src/settings.ts';
import { memoryStore } from '../src/store.ts';

describe('createSettings', () => {
  it('starts from the defaults, with reduced motion following the system', () => {
    expect(createSettings(memoryStore()).get()).toEqual({
      sound: true,
      reducedMotion: false,
      hintLanguage: 'vi',
    });
    expect(createSettings(memoryStore(), { prefersReducedMotion: true }).get().reducedMotion).toBe(
      true,
    );
    expect(defaultSettings(true).reducedMotion).toBe(true);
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
    expect(later.get()).toEqual({ sound: false, reducedMotion: true, hintLanguage: 'vi' });
  });

  it('ignores unknown and invalid values', () => {
    const store = memoryStore();
    store.set(
      SETTINGS_KEY,
      JSON.stringify({ sound: 'loud', reducedMotion: true, hintLanguage: 'fr', extra: 1 }),
    );
    const settings = createSettings(store);
    expect(settings.get()).toEqual({ sound: true, reducedMotion: true, hintLanguage: 'vi' });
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
