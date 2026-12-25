/**
 * Every text in the game, in English. This file sets the shape: vi.ts has the same keys, or it
 * doesn't compile (docs/inner-journey/technical-spec.md, "Languages").
 */
export const en = {
  title: 'Inner Journey',
  pitch: 'Walk a quiet river upstream, and leave a few things behind.',
  language: 'Language',
  begin: 'Begin',
  continue: 'Continue',
  toTitle: 'Back to the title',
  loading: 'Loading the river…',
  failed: "The river didn't load. Check your connection, then try again. Your walk is safe.",
  retry: 'Try again',
  unsupported:
    "The walk needs WebGL 2, and this browser doesn't have it. An up-to-date Chrome, Edge, Firefox or Safari does.",
  lost: {
    title: 'The picture stopped',
    text: 'This device needed its graphics memory for something else. Your walk is safe.',
    carryOn: 'Carry on',
  },
  /** Until the shore exists (IJ1). */
  early: "An early build. So far there's only the sky.",
};

export type Texts = typeof en;
