import { describe, expect, it } from 'vitest';
import scenesMd from '../content/scenes.md?raw';
import { conditionText, effectsText, renderScenes } from '../scripts/render.ts';
import { all, any, atLeast, below, chance, flag, fx, not, trait } from '../src/content/types.ts';

describe('content/scenes.md', () => {
  it('is up to date with the scenes: run `pnpm --filter @tanpk-games/em-simulator scenes`', () => {
    expect(scenesMd).toBe(`${renderScenes()}\n`);
  });

  it('writes conditions and effects in words', () => {
    expect(conditionText(all())).toBe('always');
    expect(
      conditionText(all(flag('huy_vague'), not(any(flag('huy_clear'), trait('linh:overloaded'))))),
    ).toBe('`huy_vague` and not (`huy_clear` or Linh is overloaded)');
    expect(conditionText(flag('you_bottleneck', 2))).toBe('`you_bottleneck` set 2+ times');
    expect(conditionText(atLeast('delivery', 60))).toBe('Delivery ≥ 60');
    expect(conditionText(below('trust', 40))).toBe('Trust < 40');
    expect(conditionText(chance(0.8))).toBe('80% chance');
    expect(effectsText(fx('T++ D-', 'linh_heard'))).toBe(
      'Trust +10, Delivery −5; sets `linh_heard`.',
    );
    expect(effectsText({ meters: {}, set: [], clear: ['linh_flight_risk'] })).toBe(
      'No meter change; clears `linh_flight_risk`.',
    );
  });
});
