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
  scene:
    "The river. W, A, S, D to walk, the arrow keys to look around, E to use what's near, Escape to pause.",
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
    light: {
      keys: 'Something glows by the driftwood, on your right',
      touch: 'Something glows by the driftwood, on your right',
    },
  },
  /** What can be done with the thing at hand. On a keyboard, its key comes first: "E: ...". */
  prompts: {
    fragments: {
      boat: 'Pick up the paper boat',
      letter: 'Pick up the letter',
      key: 'Pick up the small key',
      watch: 'Pick up the watch',
      cup: 'Pick up the cup',
    },
    stones: {
      ripple: 'Touch the stone with the ripple',
      leaf: 'Touch the stone with the leaf',
      wave: 'Touch the stone with the wave',
    },
    crystal: 'Turn the crystal',
    keepsakes: {
      swing: 'Look at the swing',
      chair: 'Look at the chair',
      ribbons: 'Look at the ribbons',
    },
    gates: {
      stones: 'Look into the water',
      mist: 'Look into the mist',
      bridge: 'Look across',
      arch: 'Look at the arch',
    },
  },
  fragments: {
    boat: {
      name: 'The paper boat',
      line: 'Someone folded this with care, and never let it sail.',
    },
    letter: {
      name: 'The unsent letter',
      line: 'Every word is still here. Only the reason to send it has gone.',
    },
    key: {
      name: 'The small key',
      line: 'The door it opened is long gone. It still fits the hand.',
    },
    watch: { name: 'The stopped watch', line: "Its hands stopped. The river didn't." },
    cup: { name: 'The empty cup', line: 'It has room for something now.' },
  },
  keep: 'Keep it',
  /** What the Guide says, once each. */
  guide: {
    shore: "Good morning. There's no hurry.",
    path: 'People leave things here. Not lost. Set down.',
    stones: 'They always speak in the same order.',
    light: "Light goes where it's turned. Start with the first one.",
    falls: 'The end of the walk is the start of the river.',
  },
  /** What someone sees when they look at it. */
  keepsakes: {
    swing: 'It still sways a little, as if someone had just got up.',
    chair: "Whoever sat here wasn't in a hurry either.",
    ribbons: 'Each one was tied for someone. The wind goes through them all.',
  },
  /** At a way that's closed: what it waits for. */
  closed: {
    stones:
      'There are flat stones under the water, waiting. Something by the driftwood may wake them.',
    mist: 'There are stairs in there. The mist thins a little with everything you find.',
    bridge: 'An island, and no way across. The three standing stones may know one.',
    arch: 'Vines keep the arch closed. They would make way for light.',
  },
  /** While it opens. */
  opened: {
    stones: 'One after another, the stones come up out of the water.',
    mist: 'The mist lifts. The stairs were here all along.',
    bridge: 'Out of the three notes, a bridge of light grows.',
    arch: 'The light runs down the arch, and the vines draw back.',
  },
  skip: 'Skip',
  graphics: 'Graphics',
  qualities: { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' },
};

export type Texts = typeof en;
