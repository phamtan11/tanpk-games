import type { Action } from 'svelte/action';

/**
 * Moves focus to the element when it appears, if `when` is true. Each screen and each step
 * starts with a heading that takes focus (tabindex="-1"), so screen readers read it out and the
 * keyboard carries on from there.
 */
export const focusIf: Action<HTMLElement, boolean> = (node, when) => {
  if (when) node.focus();
};
