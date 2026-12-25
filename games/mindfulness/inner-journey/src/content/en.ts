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
  /** Read out when the scene takes the focus. */
  scene: 'The river. W, A, S, D to walk, the arrow keys to look around, Escape to pause.',
  areas: {
    shore: 'Awakening Shore',
    path: 'Whispering Path',
    river: 'Flowing River',
    falls: 'Quiet Falls',
  },
  /** One at a time, each gone once the player has done it. */
  hints: {
    look: {
      keys: 'Look around: click the scene and move the mouse, or use the arrow keys',
      touch: 'Look around: drag a finger over the scene',
    },
    walk: {
      keys: 'Walk: W, A, S, D. Hold Shift to hurry',
      touch: 'Walk: push the stick on the left',
    },
  },
  graphics: 'Graphics',
  qualities: { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' },
};

export type Texts = typeof en;
