/**
 * Layout checks shared by the specs. WCAG 1.4.10 and 1.4.12: a 320px screen, and the spacing a
 * reader may set in their own style sheet. axe can't see either: text that runs out of its box,
 * or a box that cuts it off. Adding the style sheet needs `bypassCSP: true`.
 */
import type { Page } from '@playwright/test';

export const TEXT_SPACING =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';

/** Text running out of its own box. Unless the box is inline, its words don't fit in it. */
export function textSpills(page: Page) {
  return page.evaluate(() => {
    const spills: string[] = [];
    const hasText = (el: Element) =>
      [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    for (const el of document.querySelectorAll('body *')) {
      const { display, overflowX } = getComputedStyle(el);
      if (!hasText(el) || display === 'inline' || overflowX !== 'visible') continue;
      if (el.closest('[aria-hidden="true"]')) continue; // decoration
      if (el.scrollWidth > el.clientWidth + 1) spills.push(el.textContent?.trim().slice(0, 30));
    }
    return spills;
  });
}

/** Text cut off by a box that hides its overflow, skipping text hidden on purpose. */
export function textCutOff(page: Page) {
  return page.evaluate(() => {
    type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom' | 'width'>;
    const cut: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.textContent?.trim() || el.closest('[aria-hidden="true"]')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      let lines: Box[] = [...range.getClientRects()].filter((r) => r.width > 0);
      if (lines.length === 0) continue;
      for (let box: Element | null = el; box && box !== document.body; box = box.parentElement) {
        const b = box.getBoundingClientRect();
        // A visually hidden label: a 1px box on purpose.
        if (b.width <= 1 || b.height <= 1) break;
        const cs = getComputedStyle(box);
        const clipsX = ['hidden', 'clip'].includes(cs.overflowX);
        const clipsY = ['hidden', 'clip'].includes(cs.overflowY);
        const left = b.left + box.clientLeft;
        const top = b.top + box.clientTop;
        // Whatever can be scrolled to isn't cut off. From here on, it's this box that has to fit.
        if (['auto', 'scroll'].includes(cs.overflowY) && box.scrollHeight > box.clientHeight) {
          const bottom = top + box.clientHeight;
          lines = lines.map(({ left, right, width }) => ({ left, right, width, top, bottom }));
        }
        if (!clipsX && !clipsY) continue;
        const outside = lines.some(
          (r) =>
            (clipsX && (r.left < left - 1 || r.right > left + box.clientWidth + 1)) ||
            (clipsY && (r.top < top - 1 || r.bottom > top + box.clientHeight + 1)),
        );
        if (outside) cut.push(node.textContent.trim().slice(0, 30));
      }
    }
    return cut;
  });
}
