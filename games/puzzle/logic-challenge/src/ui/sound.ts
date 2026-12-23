/**
 * The game's sounds, made with Web Audio rather than recorded files, as in Vocabulary Challenge:
 * a few notes each, so they cost no downloads. Never the only signal: every sound has words too.
 * Silent until the player taps Play or Continue (browsers only allow audio after a tap), and
 * whenever the player's Sound setting is off.
 */
export type Cue = 'right' | 'wrong' | 'level' | 'end';

/** [frequency in Hz, start in seconds, length in seconds] */
type Note = [number, number, number];

const CUES: Record<Cue, { wave: OscillatorType; notes: Note[] }> = {
  right: {
    wave: 'triangle',
    notes: [
      [659, 0, 0.09],
      [988, 0.08, 0.16],
    ],
  },
  wrong: {
    wave: 'sine',
    notes: [
      [220, 0, 0.12],
      [175, 0.1, 0.22],
    ],
  },
  // A new level: the right-answer notes, then one higher.
  level: {
    wave: 'triangle',
    notes: [
      [587, 0, 0.08],
      [880, 0.08, 0.08],
      [1175, 0.16, 0.22],
    ],
  },
  end: {
    wave: 'triangle',
    notes: [
      [523, 0, 0.12],
      [659, 0.12, 0.12],
      [784, 0.24, 0.12],
      [1047, 0.36, 0.32],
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
