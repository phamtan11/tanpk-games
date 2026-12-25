/**
 * The music of the river, as numbers: slow chords that come and go like the light, a few notes
 * over them, and as much silence as sound. It's made while it plays, and each day has its own: the
 * same seed gives the same music. Everything is in the one scale (sound.ts), so it's in tune with
 * whatever the player touches. world/audio.ts plays it.
 */
import type { AreaId } from '../content/ids.ts';
import { createRng, type Rng } from './noise.ts';
import type { Note } from './sound.ts';

/** Where the player is, as far as the music minds. */
export type Mood = AreaId | 'ending';

export interface Tone {
  readonly note: Note;
  /** Seconds after the phrase begins. */
  readonly at: number;
  readonly seconds: number;
  /** 0 to 1. */
  readonly loud: number;
  /** A chord's tone swells and fades. The others are struck, softly. */
  readonly pad: boolean;
}

export interface Phrase {
  readonly tones: readonly Tone[];
  /** How long until the next one, silence included. */
  readonly seconds: number;
}

/** The chords, from low to high. The first is where the music comes from and goes back to. */
export const CHORDS: readonly (readonly Note[])[] = [
  ['d3', 'a3', 'fis4'],
  ['b2', 'fis3', 'd4'],
  ['d3', 'a3', 'e4'],
  ['a2', 'e3', 'b3'],
  ['b2', 'fis3', 'a3', 'e4'],
  ['d3', 'b3', 'fis4'],
];
/** What the notes over them are chosen from: a neighbour is always a small step away. */
const LADDER: readonly Note[] = ['a4', 'b4', 'd5', 'e5', 'fis5', 'a5'];
/** The end of the walk has a tune of its own: down the scale, home. */
const HOME: readonly Note[] = ['fis5', 'e5', 'd5', 'b4', 'a4', 'd5'];

interface Manner {
  /** How often there are notes over a chord, and how many at most. */
  readonly sings: number;
  readonly most: number;
  /** How much silence there is after a chord, in seconds: from, and up to. */
  readonly rest: readonly [number, number];
}
const MANNERS: Readonly<Record<Mood, Manner>> = {
  shore: { sings: 0.5, most: 3, rest: [5, 11] },
  path: { sings: 0.7, most: 4, rest: [4, 9] },
  river: { sings: 0.85, most: 5, rest: [2, 7] },
  falls: { sings: 0.6, most: 3, rest: [4, 9] },
  ending: { sings: 1, most: HOME.length, rest: [1, 3] },
};

const between = (rng: Rng, from: number, to: number) => from + (to - from) * rng.next();

/** The music of one day: ask for the next phrase whenever the last one is nearly over. */
export function createMusic(seed: string): { next(mood: Mood): Phrase } {
  const rng = createRng(`inner-journey/music/${seed}`);
  let chord = -1;
  let since = 0;
  let step = 2;
  return {
    next(mood) {
      const { sings, most, rest } = MANNERS[mood];
      // Home at the start, at the end, and never long away from it.
      if (chord < 0 || mood === 'ending' || since >= 3) {
        chord = 0;
        since = 0;
      } else {
        // Never the same one twice in a row.
        chord = (chord + rng.int(1, CHORDS.length - 1)) % CHORDS.length;
        since = chord === 0 ? 0 : since + 1;
      }
      const long = between(rng, 13, 17);
      const tones: Tone[] = CHORDS[chord]!.map((note, i, all) => ({
        note,
        // From the lowest up, one after another.
        at: i * between(rng, 0.7, 1.6),
        seconds: long - i,
        loud: (0.5 - 0.08 * i) / Math.sqrt(all.length),
        pad: true,
      }));
      if (rng.next() < sings) {
        const count = mood === 'ending' ? most : rng.int(2, most);
        let at = between(rng, 3.5, 5.5);
        for (let n = 0; n < count; n += 1) {
          step = Math.min(LADDER.length - 1, Math.max(0, step + rng.int(-2, 2)));
          const note = mood === 'ending' ? HOME[n]! : LADDER[step]!;
          tones.push({ note, at, seconds: 5, loud: between(rng, 0.1, 0.17), pad: false });
          at += mood === 'ending' ? 1.7 : [1.3, 1.9, 2.6][rng.int(0, 2)]!;
        }
      }
      return { tones, seconds: long + between(rng, rest[0], rest[1]) };
    },
  };
}

/** The day somebody plays on, by their own calendar. */
export const dayOf = (now: Date): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
