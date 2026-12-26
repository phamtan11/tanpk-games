/**
 * The names of everything the save can mention. Permanent: a saved walk refers to them, so an id
 * is never renamed or reused. What each one looks like and says is elsewhere in src/content.
 */

/** The areas, in the order the river is walked. */
export const AREA_IDS = ['shore', 'path', 'river', 'falls'] as const;
export type AreaId = (typeof AREA_IDS)[number];

/** The Memory Fragments, in the order they're met. */
export const FRAGMENT_IDS = ['boat', 'letter', 'key', 'watch', 'cup'] as const;
export type FragmentId = (typeof FRAGMENT_IDS)[number];

/** The ways from one island to the next, in the order they open. */
export const GATE_IDS = ['stones', 'mist', 'bridge', 'arch'] as const;
export type GateId = (typeof GATE_IDS)[number];

/** The Guide's lines, by where they're said. */
export const LINE_IDS = ['shore', 'path', 'river', 'stones', 'light', 'falls'] as const;
export type LineId = (typeof LINE_IDS)[number];

/** The words a leaf can carry in Let It Go. A leaf can also have none. */
export const LEAF_WORDS = ['worry', 'regret', 'expectation', 'attachment'] as const;
export type LeafWord = (typeof LEAF_WORDS)[number];

/** What the journal calls a sitting: the walk itself, or one of the two meditations. */
export const SESSION_KINDS = ['walk', 'breathing', 'leaf'] as const;
export type SessionKind = (typeof SESSION_KINDS)[number];

/** Where a reflection was written. */
export const REFLECTION_SOURCES = ['leaf', 'breathing', 'ending'] as const;
export type ReflectionSource = (typeof REFLECTION_SOURCES)[number];
