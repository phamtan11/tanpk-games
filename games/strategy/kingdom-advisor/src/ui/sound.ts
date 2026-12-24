/**
 * The game's sounds, made with Web Audio rather than recorded files, as in the other games: a
 * few notes each, so they cost no downloads. Never the only signal: every sound has words too.
 * Silent until the player taps a button (browsers only allow audio after a tap), and whenever
 * the player's Sound setting is off.
 */
export type Cue = 'seal' | 'page' | 'reign' | 'fall';

/** [frequency in Hz, start in seconds, length in seconds] */
type Note = [number, number, number];

const CUES: Record<Cue, { wave: OscillatorType; notes: Note[] }> = {
  // The wax pressed: a low thud and a soft knock.
  seal: {
    wave: 'sine',
    notes: [
      [110, 0, 0.22],
      [165, 0.05, 0.12],
    ],
  },
  // A season turns: two quiet notes.
  page: {
    wave: 'triangle',
    notes: [
      [392, 0, 0.14],
      [523, 0.12, 0.22],
    ],
  },
  // The reign ends well: a short fanfare.
  reign: {
    wave: 'triangle',
    notes: [
      [392, 0, 0.14],
      [523, 0.14, 0.14],
      [659, 0.28, 0.14],
      [784, 0.42, 0.4],
    ],
  },
  // The reign falls.
  fall: {
    wave: 'sine',
    notes: [
      [330, 0, 0.2],
      [262, 0.18, 0.2],
      [196, 0.36, 0.42],
    ],
  },
};

const VOLUME = 0.14;

export class Sound {
  #context: AudioContext | undefined;

  constructor(private readonly enabled: () => boolean) {}

  /** Call from a tap: creates or wakes the audio context. */
  unlock(): void {
    if (typeof AudioContext === 'undefined') return;
    this.#context ??= new AudioContext();
    if (this.#context.state === 'suspended') void this.#context.resume();
  }

  play(cue: Cue): void {
    const context = this.#context;
    if (!context || context.state !== 'running' || !this.enabled()) return;
    const { wave, notes } = CUES[cue];
    const now = context.currentTime;
    for (const [frequency, start, length] of notes) {
      const at = now + start;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = wave;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(VOLUME, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + length + 0.02);
    }
  }

  suspend(): void {
    if (this.#context?.state === 'running') void this.#context.suspend();
  }

  resume(): void {
    if (this.#context?.state === 'suspended') void this.#context.resume();
  }

  close(): void {
    void this.#context?.close();
    this.#context = undefined;
  }
}
