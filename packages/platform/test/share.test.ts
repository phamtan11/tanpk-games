import { afterEach, describe, expect, it, vi } from 'vitest';
import { canShare, copyText, shareTextSheet } from '../src/share.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sharing a result', () => {
  it('knows whether there is a share sheet', () => {
    vi.stubGlobal('navigator', {});
    expect(canShare()).toBe(false);
    vi.stubGlobal('navigator', { share: () => Promise.resolve() });
    expect(canShare()).toBe(true);
    vi.stubGlobal('navigator', undefined);
    expect(canShare()).toBe(false);
  });

  it('copies the text, or says it could not', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await copyText('4/5')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('4/5');

    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('no')) } });
    expect(await copyText('4/5')).toBe(false);
    vi.stubGlobal('navigator', {});
    expect(await copyText('4/5')).toBe(false);
  });

  it('opens the share sheet, and tells a closed sheet from a failure', async () => {
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { share });
    expect(await shareTextSheet('4/5')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ text: '4/5' });

    vi.stubGlobal('navigator', {
      share: () => Promise.reject(new DOMException('closed', 'AbortError')),
    });
    expect(await shareTextSheet('4/5')).toBe('cancelled');
    vi.stubGlobal('navigator', {
      share: () => Promise.reject(new DOMException('no', 'NotAllowedError')),
    });
    expect(await shareTextSheet('4/5')).toBe('failed');
  });
});
