import { describe, expect, it } from 'vitest';
import {
  CHORDS,
  createMusic,
  dayOf,
  type Mood,
  type Phrase,
  type Tone,
} from '../src/logic/music.ts';
import { SCALE } from '../src/logic/sound.ts';

const MOODS: readonly Mood[] = ['shore', 'path', 'river', 'falls', 'ending'];
const played = (seed: string, mood: Mood, count = 40): Phrase[] => {
  const music = createMusic(seed);
  return Array.from({ length: count }, () => music.next(mood));
};
const pads = ({ tones }: Phrase) => tones.filter(({ pad }) => pad);

describe('the music', () => {
  it('is the same all day, and another the next', () => {
    expect(played('2026-12-25', 'river')).toEqual(played('2026-12-25', 'river'));
    expect(played('2026-12-25', 'river')).not.toEqual(played('2026-12-26', 'river'));
    expect(dayOf(new Date(2026, 11, 5, 23, 59))).toBe('2026-12-5');
  });

  it('is in the scale, slow, and leaves room', () => {
    for (const mood of MOODS) {
      for (const phrase of played('a', mood)) {
        const { tones, seconds } = phrase;
        for (const { note, at, seconds: long, loud } of tones) {
          expect(SCALE).toHaveProperty(note);
          expect(at).toBeGreaterThanOrEqual(0);
          expect(loud).toBeGreaterThan(0);
          expect(long).toBeGreaterThan(4);
        }
        // A chord has died away before the next one begins, or as it does.
        for (const { at, seconds: long } of pads(phrase))
          expect(at + long).toBeLessThan(seconds + 3);
        // All of it together never gets louder than the speakers can.
        expect(pads(phrase).reduce((sum, { loud }) => sum + loud, 0)).toBeLessThan(1);
        expect(seconds).toBeGreaterThan(13);
        expect(seconds).toBeLessThan(29);
      }
    }
  });

  it('never plays the same chord twice in a row, and comes home before long', () => {
    const lowest = (phrase: Phrase) =>
      pads(phrase)
        .map(({ note }) => note)
        .join(' ');
    const home = CHORDS[0]!.join(' ');
    const all = played('b', 'path', 200).map(lowest);
    expect(all[0]).toBe(home);
    let away = 0;
    all.forEach((chord, i) => {
      if (i > 0) expect(chord).not.toBe(all[i - 1]);
      away = chord === home ? 0 : away + 1;
      expect(away).toBeLessThan(5);
    });
    expect(new Set(all).size).toBe(CHORDS.length);
  });

  it('has notes over the chords that go by small steps, more of them by the river', () => {
    const over = (mood: Mood) =>
      played('c', mood, 100).map(({ tones }) => tones.filter(({ pad }) => !pad));
    const many = (all: readonly Tone[][]) => all.reduce((sum, { length }) => sum + length, 0);
    expect(many(over('river'))).toBeGreaterThan(1.3 * many(over('shore')));
    for (const notes of over('river')) {
      notes.forEach(({ note, at }, i) => {
        const last = notes[i - 1];
        if (!last) return;
        expect(at).toBeGreaterThan(last.at + 1);
        // No more than a fifth.
        expect(Math.abs(Math.log2(SCALE[note] / SCALE[last.note]))).toBeLessThan(0.6);
      });
    }
  });

  it('has a tune for the end of the walk, over the chord of home', () => {
    const [first, second] = played('d', 'ending', 2) as [Phrase, Phrase];
    const tune = (phrase: Phrase) => phrase.tones.filter(({ pad }) => !pad).map(({ note }) => note);
    expect(tune(first)).toEqual(['fis5', 'e5', 'd5', 'b4', 'a4', 'd5']);
    expect(tune(second)).toEqual(tune(first));
    expect(pads(first).map(({ note }) => note)).toEqual(CHORDS[0]);
  });
});
