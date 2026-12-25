/**
 * What Inner Journey saves (storageVersion 1): the walk, the sittings, the reflections and the
 * game's own settings. It lives in this browser only, and in the file a player exports.
 *
 * `parseSave` reads anything without throwing, and keeps all it can: a wrong value falls back to
 * its default, a number is brought into its range, an unknown id is left out. A person's own
 * words are never cut or dropped, whatever the limits say: those apply when something is written.
 */
import { isRecord } from '@tanpk-games/platform';
import {
  AREA_IDS,
  FRAGMENT_IDS,
  LEAF_WORDS,
  LINE_IDS,
  REFLECTION_SOURCES,
  SESSION_KINDS,
  type AreaId,
  type FragmentId,
  type LeafWord,
  type LineId,
  type ReflectionSource,
  type SessionKind,
} from '../content/ids.ts';

/** Dates are ISO strings, with the time. */
export interface FoundFragment {
  readonly id: FragmentId;
  readonly on: string;
}

export interface Chapter {
  readonly begun: string;
  /** Where Continue starts: this area's safe spot. */
  readonly area: AreaId;
  readonly visited: readonly AreaId[];
  readonly fragments: readonly FoundFragment[];
  /** Silent Stones is solved. */
  readonly stones: boolean;
  /** Flowing Light is solved. */
  readonly light: boolean;
  /** The Guide's lines already heard. */
  readonly lines: readonly LineId[];
  readonly finished?: string;
}

export interface Sitting {
  readonly kind: SessionKind;
  readonly on: string;
  /** Time spent active, never counting a pause. */
  readonly seconds: number;
  /** For a meditation: it reached its end, rather than being ended early. */
  readonly completed?: boolean;
}

export interface Reflection {
  readonly id: string;
  readonly on: string;
  readonly from: ReflectionSource;
  readonly word?: LeafWord;
  readonly text: string;
}

export const QUALITIES = ['auto', 'low', 'medium', 'high'] as const;
export type QualitySetting = (typeof QUALITIES)[number];
export const BREATH_MINUTES = [1, 2, 3, 5] as const;
export type BreathMinutes = (typeof BREATH_MINUTES)[number];

export interface GameSettings {
  /** The volumes, 0 to 1. The player's Sound switch is the platform's, and comes first. */
  readonly master: number;
  readonly music: number;
  readonly ambience: number;
  readonly effects: number;
  readonly sensitivity: number;
  readonly invertY: boolean;
  readonly smoothCamera: boolean;
  readonly quality: QualitySetting;
  readonly breathMinutes: BreathMinutes;
  readonly showTime: boolean;
}

export interface SaveData {
  /** null before the first Begin, and after a reset. */
  readonly chapter: Chapter | null;
  readonly sessions: readonly Sitting[];
  readonly reflections: readonly Reflection[];
  readonly settings: GameSettings;
}

/** The journal keeps this many sittings, the newest. */
export const MAX_SESSIONS = 300;
export const SENSITIVITY = { min: 0.25, max: 3 } as const;
/** No sitting is longer: a day. */
const MAX_SECONDS = 24 * 60 * 60;

export const DEFAULT_SETTINGS: GameSettings = {
  master: 0.8,
  music: 0.6,
  ambience: 0.8,
  effects: 0.8,
  sensitivity: 1,
  invertY: false,
  smoothCamera: true,
  quality: 'auto',
  breathMinutes: 2,
  showTime: false,
};

export const emptySave = (): SaveData => ({
  chapter: null,
  sessions: [],
  reflections: [],
  settings: DEFAULT_SETTINGS,
});

const known = <T>(all: readonly T[], value: unknown): T | undefined =>
  all.find((item) => item === value);

const date = (value: unknown): string | undefined =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : undefined;

const list = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);

const inRange = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

/** The items of `all` that `value` lists, in the order of `all`. */
const subset = <T>(all: readonly T[], value: unknown): T[] => {
  const found = list(value);
  return all.filter((item) => found.includes(item));
};

function parseFragments(value: unknown, begun: string): FoundFragment[] {
  const found = new Map<FragmentId, string>();
  for (const item of list(value)) {
    if (!isRecord(item)) continue;
    const id = known(FRAGMENT_IDS, item.id);
    // Found is found, even if its date was lost.
    if (id && !found.has(id)) found.set(id, date(item.on) ?? begun);
  }
  return [...found].map(([id, on]) => ({ id, on }));
}

function parseChapter(value: unknown, now: Date): Chapter | null {
  if (!isRecord(value)) return null;
  const begun = date(value.begun) ?? now.toISOString();
  const area = known(AREA_IDS, value.area) ?? 'shore';
  const visited = subset(AREA_IDS, value.visited);
  const finished = date(value.finished);
  return {
    begun,
    area,
    visited: AREA_IDS.filter((id) => id === area || visited.includes(id)),
    fragments: parseFragments(value.fragments, begun),
    stones: value.stones === true,
    light: value.light === true,
    lines: subset(LINE_IDS, value.lines),
    ...(finished ? { finished } : {}),
  };
}

function parseSitting(value: unknown): Sitting[] {
  if (!isRecord(value)) return [];
  const kind = known(SESSION_KINDS, value.kind);
  const on = date(value.on);
  if (!kind || !on) return [];
  const seconds = Math.round(inRange(value.seconds, 0, MAX_SECONDS, 0));
  return [
    { kind, on, seconds, ...(kind === 'walk' ? {} : { completed: value.completed === true }) },
  ];
}

function parseReflections(value: unknown, now: Date): Reflection[] {
  const ids = new Set<string>();
  return list(value).flatMap((item, index) => {
    if (!isRecord(item) || typeof item.text !== 'string' || !item.text.trim()) return [];
    // An id is only for finding it again: a missing or repeated one gets a new one.
    const wanted = typeof item.id === 'string' && item.id ? item.id : `r${index}`;
    let id = wanted;
    for (let n = 2; ids.has(id); n += 1) id = `${wanted}-${n}`;
    ids.add(id);
    const word = known(LEAF_WORDS, item.word);
    return [
      {
        id,
        on: date(item.on) ?? now.toISOString(),
        from: known(REFLECTION_SOURCES, item.from) ?? 'ending',
        ...(word ? { word } : {}),
        text: item.text,
      },
    ];
  });
}

function parseSettings(value: unknown): GameSettings {
  if (!isRecord(value)) return DEFAULT_SETTINGS;
  const volume = (key: 'master' | 'music' | 'ambience' | 'effects') =>
    inRange(value[key], 0, 1, DEFAULT_SETTINGS[key]);
  const flag = (key: 'invertY' | 'smoothCamera' | 'showTime') =>
    typeof value[key] === 'boolean' ? value[key] : DEFAULT_SETTINGS[key];
  return {
    master: volume('master'),
    music: volume('music'),
    ambience: volume('ambience'),
    effects: volume('effects'),
    sensitivity: inRange(
      value.sensitivity,
      SENSITIVITY.min,
      SENSITIVITY.max,
      DEFAULT_SETTINGS.sensitivity,
    ),
    invertY: flag('invertY'),
    smoothCamera: flag('smoothCamera'),
    quality: known(QUALITIES, value.quality) ?? DEFAULT_SETTINGS.quality,
    breathMinutes: known(BREATH_MINUTES, value.breathMinutes) ?? DEFAULT_SETTINGS.breathMinutes,
    showTime: flag('showTime'),
  };
}

/** Reads saved data, keeping everything that makes sense. `now` stands in for a lost date. */
export function parseSave(value: unknown, now = new Date()): SaveData {
  if (!isRecord(value)) return emptySave();
  return {
    chapter: parseChapter(value.chapter, now),
    sessions: list(value.sessions).flatMap(parseSitting).slice(-MAX_SESSIONS),
    reflections: parseReflections(value.reflections, now),
    settings: parseSettings(value.settings),
  };
}

/**
 * The save with the walk put back to its beginning, before the first step. The journal goes only
 * if the player says so, and how they like the game stays.
 */
export const afresh = (save: SaveData, journalToo: boolean): SaveData => ({
  ...save,
  chapter: null,
  ...(journalToo ? { sessions: [], reflections: [] } : {}),
});

/** The save with the walk begun. A walk that's already begun carries on as it is. */
export function begin(save: SaveData, now = new Date()): SaveData {
  if (save.chapter) return save;
  return {
    ...save,
    chapter: {
      begun: now.toISOString(),
      area: 'shore',
      visited: ['shore'],
      fragments: [],
      stones: false,
      light: false,
      lines: [],
    },
  };
}
