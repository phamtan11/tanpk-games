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
  /** On the title: River Breathing, without the walk. */
  breathe: 'Breathe',
  toTitle: 'Back to the title',
  loading: 'Loading the river…',
  failed: "The river didn't load. Check your connection, then try again. Your walk is safe.",
  retry: 'Try again',
  unsupported:
    "The walk needs WebGL 2, and this browser doesn't have it. An up-to-date Chrome, Edge, Firefox or Safari does.",
  /** Without a graphics chip, or with it switched off in the browser. */
  slow: 'This browser draws without the graphics chip, so the walk will be very slow. Breathe works as it should.',
  lost: {
    title: 'The picture stopped',
    text: 'This device needed its graphics memory for something else. Your walk is safe.',
    carryOn: 'Carry on',
  },
  /** Read out when the scene takes the focus. */
  scene:
    "The river. W, A, S, D to walk, the arrow keys to look around, E to use what's near, M for the menu, Escape to pause.",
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
      keys: 'Something glows by the driftwood, close to where you woke up',
      touch: 'Something glows by the driftwood, close to where you woke up',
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
    seats: {
      breathing: 'Sit down and breathe',
      leaf: 'Sit down and let a leaf go',
      ending: 'Sit by the water',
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
    river: 'Where the river is widest, it is easiest to cross. Follow the flat stones.',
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
  /** In front of water that's too deep to wade: where to cross. */
  deep: {
    river: "It's too deep here. Flat stones lead across where the river is widest.",
    falls: "It's too deep here. Below the pool, the water is shallow enough to wade.",
  },
  /** While it opens. */
  opened: {
    stones: 'One after another, the stones come up out of the water.',
    mist: 'The mist lifts. The stairs were here all along.',
    bridge: 'Out of the three notes, a bridge of light grows.',
    arch: 'The light runs down the arch, and the vines draw back.',
  },
  /** What both meditations have. Nothing here promises anything, and nothing says well done. */
  sitting: {
    notNow: 'Not now',
    showTime: 'Show the time left',
    left: 'Time left',
    end: 'End here',
  },
  breathing: {
    name: 'River Breathing',
    text: "Follow the light, or don't. Breathe at your own pace. If you feel light-headed, breathe normally.",
    howLong: 'How long',
    minutes: { 1: '1 minute', 2: '2 minutes', 3: '3 minutes', 5: '5 minutes' },
    in: 'Breathe in',
    out: 'Breathe out',
  },
  leaf: {
    name: 'Let It Go',
    text: 'Choose a leaf. It can carry a word, or nothing at all.',
    carries: 'What the leaf carries',
    words: {
      worry: 'Worry',
      regret: 'Regret',
      expectation: 'Expectation',
      attachment: 'Attachment',
    },
    none: 'Nothing',
    write: 'A line or two, if you like',
    note: "Up to 500 characters. They aren't kept anywhere: they go with the leaf.",
    go: 'Let it go',
    /** One at a time, on its way down the river. */
    lines: {
      first: "You don't have to push. The river does the carrying.",
      second: 'You can watch it go without following.',
      third: "It can still matter. You're just not holding it right now.",
    },
  },
  /** One question afterwards. The same words whether somebody stayed to the end or not. */
  reflection: {
    questions: {
      breathing: 'What do you notice now?',
      leaf: 'What are you ready to release today?',
      ending: 'What will you leave with the river?',
    },
    after: {
      breathing: 'You can sit down again whenever you like.',
      leaf: 'The leaf goes on down the river.',
    },
    note: 'Up to 500 characters. If you save them, they stay in this browser only, and in the file if you export your progress.',
    save: 'Save',
    without: 'Go on without saving',
    goOn: 'Go on',
    full: 'This browser already keeps 200 reflections, and has no room for another. You can delete some in the journal.',
    saved: 'Saved, in this browser only.',
  },
  /** At the end of the walk. */
  ending: {
    name: 'The end of the walk',
    line: 'Some things become lighter when we stop holding them.',
    stay: 'Stay a while',
    /** While there's something written that isn't saved. */
    stayWithout: 'Stay a while, without saving',
    leaveWithout: 'Back to the title, without saving',
  },
  skip: 'Skip',
  /** Opens over the walk. */
  menu: 'Menu',
  back: 'Back',
  toWalk: 'Back to the walk',
  journal: {
    name: 'Journal',
    memories: 'Memories',
    noMemories: 'What you pick up on the way comes to lie here.',
    more: 'There may be more along the river.',
    places: 'Places',
    noPlaces: 'The places you walk through are drawn here.',
    sitting: 'Walks and sittings',
    noSitting: 'Your visits are listed here, once you have walked or sat down for a while.',
    kinds: { walk: 'A walk', breathing: 'River Breathing', leaf: 'Let It Go' },
    /** "3 min 20 s" */
    minutes: 'min',
    seconds: 's',
    reflections: 'Reflections',
    noReflections: 'What you write after sitting down, and choose to save, is kept here.',
    /** Where it was written, and what the leaf carried. */
    from: {
      breathing: 'After River Breathing',
      leaf: 'After Let It Go',
      ending: 'At the end of the walk',
    },
    note: 'All of this is in this browser only. If you export your progress, it is in that file too.',
    delete: 'Delete',
    sure: 'Delete it for good?',
    keep: 'Keep it',
    deleted: 'Deleted.',
    older: 'Show older ones',
  },
  settings: {
    name: 'Settings',
    language: 'Language',
    sounds: 'Sound',
    sound: 'Sound on',
    master: 'All sounds',
    music: 'Music',
    ambience: 'River, wind and birds',
    effects: 'Steps, notes and breathing tones',
    looking: 'Looking around',
    sensitivity: 'Speed',
    invertY: 'Up and down the other way round',
    smoothCamera: 'The view follows softly',
    picture: 'Picture',
    graphics: 'Graphics',
    qualities: { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' },
    reducedMotion: 'Less motion',
    startOver: 'Start over',
    startOverText:
      'The walk goes back to its first step. What you found on the way lies there again.',
    journalToo: 'Empty the journal too, with everything you wrote',
    startOverSure: 'Yes, start over',
    keepWalk: 'Keep my walk',
    over: 'The walk begins again at the shore.',
    overAll: 'The walk begins again at the shore, and the journal is empty.',
  },
  about: {
    name: 'About',
    text: 'A quiet walk up a river, with two small practices on the way: slowing the breath on purpose, and noticing a thought and letting it pass. You never need either to go on.',
    care: "This is a game. It isn't therapy or medical advice, and doesn't take the place of either. If you're having a hard time, please talk to someone you trust or to a professional.",
    keeps: 'What you write stays in this browser. Nothing is sent anywhere.',
    thanks: 'With thanks to',
    /** What each of them made. Their names are in src/ui/About.svelte. */
    credits: {
      wanderer: "the figure under the Wanderer's cloak",
      nature: 'the trees, the plants and the stones',
      river: 'the sound of the river',
      birds: 'the birds',
      letters: 'the letters of the titles',
      picture: 'the library that draws the picture',
    },
    ours: 'Everything else is made for this game: the land, the water, the light, the music and the words.',
  },
  /** One line on Your shelf, on the site: how far the walk has come. */
  shelf: {
    at: {
      shore: 'The River: at the Awakening Shore',
      path: 'The River: on the Whispering Path',
      river: 'The River: by the Flowing River',
      falls: 'The River: at the Quiet Falls',
    },
    finished: 'The River, walked to its beginning',
  },
};

export type Texts = typeof en;
