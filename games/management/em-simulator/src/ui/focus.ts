import type { Action } from 'svelte/action';

/**
 * Moves focus to the element when it appears, if `when` is true. Each screen and each step
 * starts with a heading that takes focus (tabindex="-1"), so screen readers read it out and the
 * keyboard carries on from there.
 */
export const focusIf: Action<HTMLElement, boolean> = (node, when) => {
  if (when) node.focus();
};

/**
 * For a screen's heading: when `when` is true, the page goes back to the top (where the
 * dashboard and the start of the screen are), and the heading takes focus without scrolling.
 */
export const startHere: Action<HTMLElement, boolean> = (node, when) => {
  if (!when) return;
  window.scrollTo({ top: 0 });
  node.focus({ preventScroll: true });
};
