/**
 * Sending a daily result: copying it, or the device's share sheet where there is one. The text
 * goes only where the player sends it. Shared since Logic Challenge, the second game with a
 * result to share.
 */

/** Phones, and some desktops, have a share sheet. */
export function canShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/** Copies the text: false if the browser won't (no permission, or no clipboard). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export type ShareOutcome = 'shared' | 'cancelled' | 'failed';

/** Opens the share sheet: 'cancelled' if the player closes it without sharing. */
export async function shareTextSheet(text: string): Promise<ShareOutcome> {
  try {
    await navigator.share({ text });
    return 'shared';
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}
