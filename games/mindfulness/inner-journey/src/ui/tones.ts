/**
 * The breath as it's heard, for people who'd rather close their eyes: one soft note after another
 * joins in as the light grows, and they leave again as it shrinks. The notes are from the same
 * scale as everything else on the river. It has its own way to the speakers, because River
 * Breathing works where the world doesn't.
 */
import { smoothstep } from '../logic/noise.ts';
import { SCALE, type Note } from '../logic/sound.ts';

export interface ToneSettings {
  readonly sound: boolean;
  readonly master: number;
  readonly effects: number;
}

export interface Tones {
  /** The player has just pressed something: the browser allows sound from here on. */
  wake(): void;
  /** How full the breath is, 0 to 1. Every frame. */
  follow(full: number): void;
  /** Silence, softly. The next `follow` brings them back. */
  hush(): void;
  applySettings(settings: ToneSettings): void;
  dispose(): void;
  /** For the e2e tests: whether they sound, and how full the breath was last. */
  state(): { readonly on: boolean; readonly full: number };
}

/** When each note joins in, how full the breath is when it's all there, and how loud that is. */
const VOICES: readonly { note: Note; from: number; to: number; loud: number }[] = [
  { note: 'd3', from: 0, to: 0.45, loud: 0.34 },
  { note: 'a3', from: 0.08, to: 0.62, loud: 0.26 },
  { note: 'd4', from: 0.3, to: 0.85, loud: 0.2 },
  { note: 'a4', from: 0.55, to: 1, loud: 0.09 },
];
/** All of it together, next to the other sounds. */
const LOUD = 0.42;
/** How closely the notes follow the light, and how softly they stop, in seconds. */
const EASE = 0.09;
const FADE = 0.3;

export function createTones(settings: ToneSettings): Tones {
  let current = settings;
  let context: AudioContext | undefined;
  let master: GainNode | undefined;
  let gains: GainNode[] = [];
  let on = false;
  let full = 0;
  let sleep: ReturnType<typeof setTimeout> | undefined;

  const open = () => {
    if (context || typeof AudioContext === 'undefined') return;
    context = new AudioContext();
    master = new GainNode(context, { gain: 0 });
    const soft = new BiquadFilterNode(context, { type: 'lowpass', frequency: 1100, Q: 0.3 });
    soft.connect(master).connect(context.destination);
    gains = VOICES.map(({ note }) => {
      const gain = new GainNode(context!, { gain: 0 });
      gain.connect(soft);
      // Two that are almost the same, and a breath of the octave: warmer than one pure tone.
      for (const [by, loud] of [
        [0.9988, 0.5],
        [1.0012, 0.5],
        [2, 0.07],
      ] as const) {
        const tone = new OscillatorNode(context!, { frequency: SCALE[note] * by });
        tone.connect(new GainNode(context!, { gain: loud })).connect(gain);
        tone.start();
      }
      return gain;
    });
  };
  const settle = () => {
    if (!context || !master) return;
    clearTimeout(sleep);
    const wanted = on && current.sound;
    const volume = wanted ? LOUD * current.master * current.effects : 0;
    master.gain.setTargetAtTime(volume, context.currentTime, wanted ? EASE : FADE);
    if (wanted) {
      if (context.state !== 'running') void context.resume().catch(() => undefined);
      return;
    }
    // Nothing runs on in the background once it's quiet.
    sleep = setTimeout(() => void context?.suspend().catch(() => undefined), 5000 * FADE);
  };

  return {
    wake() {
      if (!current.sound) return;
      open();
      if (context?.state !== 'running') void context?.resume().catch(() => undefined);
    },
    follow(next) {
      full = next;
      if (!on) {
        on = true;
        if (current.sound) open();
        settle();
      }
      if (!context) return;
      const now = context.currentTime;
      VOICES.forEach(({ from, to, loud }, i) => {
        gains[i]?.gain.setTargetAtTime(loud * smoothstep(from, to, next), now, EASE);
      });
    },
    hush() {
      if (!on) return;
      on = false;
      settle();
    },
    applySettings(next) {
      const was = current;
      current = next;
      // Switched on in the middle of a breath: the player has just pressed something.
      if (on && next.sound && !was.sound) open();
      settle();
    },
    dispose() {
      clearTimeout(sleep);
      void context?.close().catch(() => undefined);
    },
    state: () => ({ on: on && current.sound && context?.state === 'running', full }),
  };
}
