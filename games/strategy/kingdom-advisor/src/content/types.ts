/**
 * Kingdom Advisor's content model: advisors, neighbours, events, options and effects, all plain
 * data, so tests can check every event and the engine (src/logic) stays the only place with
 * rules. See docs/kingdom-advisor-concept.md, "Content model".
 */

export const MEASURES = ['gold', 'food', 'military', 'happiness', 'stability'] as const;
/** Gold in crowns, food in months of stores, the other three from 0 to 100. */
export type Measure = (typeof MEASURES)[number];
export type Measures = Record<Measure, number>;

export const ADVISOR_IDS = ['odran', 'brenna', 'ilse', 'tomas', 'ancel', 'wren'] as const;
export type AdvisorId = (typeof ADVISOR_IDS)[number];

export const NEIGHBOUR_IDS = ['sael', 'kerrowan', 'dunmarch'] as const;
export type NeighbourId = (typeof NEIGHBOUR_IDS)[number];

/** Raids from Dunmarch, pirates on the Narrow Sea, and Kerrowan's army on the border. */
export const THREAT_IDS = ['raids', 'pirates', 'border'] as const;
export type ThreatId = (typeof THREAT_IDS)[number];

/** What an event is about: each advisor is more or less reliable in each. */
export const DOMAINS = ['gold', 'food', 'war', 'neighbours', 'people'] as const;
export type Domain = (typeof DOMAINS)[number];

/** The four kinds of event in the concept's content model: 8, 6, 6 and 4 of them. */
export type Kind = 'economy' | 'military' | 'diplomacy' | 'people';

export type PrincipleId =
  'gain' | 'second-order' | 'opportunity-cost' | 'undo' | 'base-rates' | 'sunk-cost' | 'dissent';

export const SEASON_NAMES = ['spring', 'summer', 'autumn', 'winter'] as const;
export type SeasonName = (typeof SEASON_NAMES)[number];

/** Marks a decision leaves behind, for later events. */
export type Flag = 'loan' | 'fort' | 'alliance' | 'match' | 'hostage' | 'charter';

/** A change to the kingdom. Measures and relations add; trade sets; flags are set once. */
export interface Effects {
  readonly gold?: number;
  readonly food?: number;
  readonly military?: number;
  readonly happiness?: number;
  readonly stability?: number;
  readonly relations?: Partial<Record<NeighbourId, number>>;
  readonly threats?: Partial<Record<ThreatId, number>>;
  readonly trade?: Partial<Record<NeighbourId, boolean>>;
  readonly set?: readonly Flag[];
}

/** When an event can come up. Everything listed must hold. */
export interface Condition {
  readonly flag?: Flag;
  readonly notFlag?: Flag;
  readonly tradeOpen?: NeighbourId;
  readonly tradeClosed?: NeighbourId;
  readonly relationAtLeast?: readonly [NeighbourId, number];
  readonly relationBelow?: readonly [NeighbourId, number];
  readonly threatAtLeast?: readonly [ThreatId, number];
}

export interface Option {
  readonly id: string;
  /** The option as the player chooses it: "Buy all the grain now". */
  readonly label: string;
  /** The decree's words, after "By order of the crown:". */
  readonly decree: string;
  /** Known effects, applied when the decree is sealed. */
  readonly now?: Effects;
  /** Effects that depend on the event's hidden fact, applied when the season ends. */
  readonly ifTrue?: Effects;
  readonly ifFalse?: Effects;
  /** Known effects that arrive in this many seasons. */
  readonly later?: { readonly in: 1 | 2 | 3; readonly effects: Effects };
  /** What happened, for the Chronicle: [if the fact was true, if it was false]. */
  readonly outcome: readonly [string, string];
}

/**
 * One advisor's advice. They back one option if they believe the event's fact is true and
 * another if they believe it false. An advisor whose agenda decides backs the same option
 * either way: that's what the player learns to spot.
 */
export interface Advice {
  readonly who: AdvisorId;
  readonly backs: readonly [string, string];
  /** What they say: [believing the fact true, believing it false]. One line if it's the same. */
  readonly says: readonly [string, string] | string;
}

export interface CouncilEvent {
  readonly id: string;
  readonly kind: Kind;
  readonly domain: Domain;
  readonly title: string;
  /** What happened, in two or three sentences. */
  readonly text: string;
  /** Only in these seasons. */
  readonly seasons?: readonly SeasonName[];
  /** Not before this season of the reign (0 is the first spring). */
  readonly from?: number;
  /** The reign's first event, always: it opens the first council. */
  readonly first?: boolean;
  readonly when?: Condition;
  /** Shown as "what led here" when the flag was set by an earlier decision. */
  readonly because?: { readonly flag: Flag; readonly text: string };
  /** The hidden fact the advisors disagree about, and how often it's true. */
  readonly fact: {
    readonly chance: number;
    /** How the Chronicle states it once known: [true, false]. */
    readonly reveal: readonly [string, string];
  };
  readonly options: readonly Option[];
  readonly advice: readonly Advice[];
  readonly principle: PrincipleId;
  /** The Chronicle's line on what the decision teaches. */
  readonly lesson: string;
}

export interface Advisor {
  readonly id: AdvisorId;
  readonly name: string;
  readonly role: string;
  /** Shown on the portrait: "a full treasury". */
  readonly wants: string;
  /** How often their belief about an event's fact is right, by domain, before a reign's shift. */
  readonly reliability: Record<Domain, number>;
}

export interface Neighbour {
  readonly id: NeighbourId;
  readonly name: string;
  readonly character: string;
  readonly relation: number;
  readonly trade: boolean;
  /** Gold a season while trade is open, at Friendly or better. Half below that. */
  readonly tradeIncome: number;
}

export type TitleId =
  | 'overthrown'
  | 'bankrupt'
  | 'prudent'
  | 'peacemaker'
  | 'golden'
  | 'beloved'
  | 'iron'
  | 'steady'
  | 'lucky';

export interface Title {
  readonly id: TitleId;
  /** "the Prudent" */
  readonly name: string;
  readonly epitaph: string;
  /** How it's earned, for How to play and the tests. */
  readonly rule: string;
}

export interface Principle {
  readonly id: PrincipleId;
  /** "Ask what the advisor gains" */
  readonly name: string;
}
