import type { Action } from 'svelte/action';

/**
 * Moves focus to the element when it appears, if `when` is true, so the keyboard and a screen
 * reader carry on from there. The game never takes focus as the page loads.
 */
export const focusIf: Action<HTMLElement, boolean> = (node, when) => {
  if (when) node.focus();
};
