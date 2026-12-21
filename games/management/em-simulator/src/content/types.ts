/**
 * The Simulator's content model: scenes, choices, conditions and effects, all plain data, so
 * tests can check every scene and the engine (src/logic) stays the only place with rules.
 * See docs/first-games-concept.md, "Content model".
 */
import type { Flag } from './flags.ts';

export const METERS = ['trust', 'delivery', 'morale', 'stakeholder'] as const;
export type Meter = (typeof METERS)[number];
export type Meters = Record<Meter, number>;

export const STYLES = ['coach', 'director', 'shield', 'driver'] as const;
/**
 * The kind of action a choice is, for the style profile. Coach: 1:1s and questions. Director:
 * deciding and assigning. Shield: protecting the team from outside. Driver: pushing for the date.
 */
export type Style = (typeof STYLES)[number];

export type CharacterId = 'linh' | 'minh' | 'trang' | 'huy' | 'sarah' | 'nam';

export type Tag =
  | 'feedback'
  | 'conflict'
  | 'delegation'
  | 'coaching'
  | 'stakeholder'
  | 'prioritisation'
  | 'wellbeing';

/** Traits drawn at the start of a run: the same scene can need a different response. */
export const TRAITS = {
  linh: ['overloaded', 'disengaged'],
  minh: ['eager', 'coasting'],
} as const;
export type Traits = { [Person in keyof typeof TRAITS]: (typeof TRAITS)[Person][number] };
export type TraitKey = {
  [Person in keyof typeof TRAITS]: `${Person}:${(typeof TRAITS)[Person][number]}`;
}[keyof typeof TRAITS];

export type PrincipleId =
  | 'sbi'
  | 'grow'
  | 'situational'
  | 'delegation'
  | 'hom'
  | 'candor'
  | 'incident'
  | 'pace'
  | 'one-to-ones';

/** What the Monday focus can make cheaper or dearer. */
export type Act = 'one-to-one' | 'focus' | 'stakeholder';

export type FocusId = 'one-to-ones' | 'focus-time' | 'push';

/**
 * A test on the run so far. Flags count how many times they were set. `chance` is only
 * allowed in a choice's variants, where the engine supplies a seeded random number.
 */
export type Condition =
  | { readonly flag: Flag; readonly atLeast?: number }
  | { readonly trait: TraitKey }
  | { readonly meter: Meter; readonly atLeast?: number; readonly below?: number }
  | { readonly chance: number }
  | { readonly not: Condition }
  | { readonly all: readonly Condition[] }
  | { readonly any: readonly Condition[] };

export interface Effects {
  /** Meter changes, before the Monday focus and before clamping to 0–100. */
  readonly meters: Partial<Meters>;
  readonly set: readonly Flag[];
  readonly clear: readonly Flag[];
}

export type Cost = 0 | 1 | 2;

/** The same action with a different person or history: replaces the fields it gives. */
export interface Variant {
  readonly when: Condition;
  readonly cost?: Cost;
  readonly effects?: Effects;
  readonly outcome?: string;
}

export interface Choice {
  /** Unique within its scene step. Saved in the run log. */
  readonly id: string;
  /** The action, in the player's voice. */
  readonly label: string;
  /** Energy. */
  readonly cost: Cost;
  readonly style: Style;
  readonly acts?: readonly Act[];
  readonly effects: Effects;
  /** What happens next, in two or three sentences. */
  readonly outcome: string;
  /** The coach's note on this choice: one sentence. */
  readonly note: string;
  readonly principle: PrincipleId;
  /** The first variant whose condition holds replaces the base. */
  readonly variants?: readonly Variant[];
}

/** One decision: a scene has one, or two when `then` follows the first. */
export interface Step {
  readonly setup: string;
  readonly choices: readonly Choice[];
}

export interface Scene extends Step {
  /** Unique, like "2.1-repair": the outline number, then the version. */
  readonly id: string;
  /** The outline number. At most one scene per slot can be drawn in a run. */
  readonly slot: string;
  readonly title: string;
  readonly weeks: readonly [number, number];
  /**
   * A payoff of earlier choices: drawn whenever the condition holds. Scenes without one are
   * drawn at random, unless pinned.
   */
  readonly when?: Condition;
  /** Drawn in every run (the week's opening or its escalation). */
  readonly pin?: boolean;
  readonly tags: readonly Tag[];
  readonly cast: readonly CharacterId[];
  /** "Monday, 9:40" */
  readonly time: string;
  readonly place: string;
  /** A second decision in the same scene, after the first one's outcome. */
  readonly then?: Step;
  /** The scene's coach's note: the principle it teaches, shown in the retro. */
  readonly note: string;
  /** Draft until an engineering manager has reviewed it (open question 8). */
  readonly status: 'draft' | 'reviewed';
}

/** Applied every Friday its condition holds: the delayed effects of earlier choices. */
export interface FridayRule {
  readonly id: string;
  readonly when: Condition;
  readonly weeks?: readonly [number, number];
  /** Applies on the first Friday its condition holds, and never again: a one-time payoff. */
  readonly once?: boolean;
  readonly effects: Effects;
  /** What the player reads at the Friday retro. */
  readonly text: string;
}

export type EndingId = 'trust' | 'cost' | 'late' | 'bottleneck' | 'lost';

export interface Ending {
  readonly id: EndingId;
  readonly title: string;
  /** Endings are checked in order. The last one's condition always holds. */
  readonly when: Condition;
  readonly text: string;
}

const LETTERS: Record<string, Meter> = { T: 'trust', D: 'delivery', M: 'morale', S: 'stakeholder' };

/** The size of a +, ++ or +++ change, as in the scene outlines. */
export const STEP_SIZES = [0, 5, 10, 15] as const;

/**
 * Meter changes in the outlines' notation: "T++ D-" is a large rise in Team trust and a small
 * fall in Delivery. Letters: T trust, D delivery, M morale, S stakeholder confidence.
 */
export function meters(notation: string): Partial<Meters> {
  const out: Partial<Meters> = {};
  for (const token of notation.split(/[\s,]+/).filter(Boolean)) {
    const match = /^([TDMS])(\++|-+)$/.exec(token.replaceAll('−', '-'));
    const meter = match && LETTERS[match[1] as string];
    const signs = match?.[2] ?? '';
    if (!meter || signs.length > 3 || meter in out) {
      throw new Error(`Bad meter change "${token}" in "${notation}"`);
    }
    const size = STEP_SIZES[signs.length] as number;
    out[meter] = signs.startsWith('+') ? size : -size;
  }
  return out;
}

/** Effects: meter changes in the outline notation, and flags to set. */
export function fx(notation: string, ...set: Flag[]): Effects {
  return { meters: meters(notation), set, clear: [] };
}

/** The same effects, also clearing flags. */
export function clearing(effects: Effects, ...clear: Flag[]): Effects {
  return { ...effects, clear: [...effects.clear, ...clear] };
}

// Condition builders, so scenes read close to the outlines.
export const flag = (name: Flag, atLeast?: number): Condition =>
  atLeast === undefined ? { flag: name } : { flag: name, atLeast };
export const trait = (key: TraitKey): Condition => ({ trait: key });
export const chance = (p: number): Condition => ({ chance: p });
export const not = (condition: Condition): Condition => ({ not: condition });
export const all = (...conditions: Condition[]): Condition => ({ all: conditions });
export const any = (...conditions: Condition[]): Condition => ({ any: conditions });
export const atLeast = (meter: Meter, value: number): Condition => ({ meter, atLeast: value });
export const below = (meter: Meter, value: number): Condition => ({ meter, below: value });
