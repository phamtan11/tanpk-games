/**
 * The table's sounds, made with Web Audio rather than recorded files, as in the other games: a
 * few notes each, so they cost no downloads (docs/poker-concept.md, Feedback). Never the only
 * signal: every sound has words too. Silent until the player taps Continue or New session
 * (browsers only allow audio after a tap), and whenever the player's Sound setting is off.
 */
export type Cue = 'card' | 'chips' | 'turn' | 'win';

/** [frequency in Hz, start in seconds, length in seconds] */
type Note = [number, number, number];

const CUES: Record<Cue, { wave: OscillatorType; notes: Note[]; volume: number }> = {
  // A soft tick, like a card landing.
  card: { wave: 'triangle', volume: 0.08, notes: [[1400, 0, 0.04]] },
  // Two short clicks, like chips.
  chips: {
    wave: 'square',
    volume: 0.05,
    notes: [
      [2200, 0, 0.03],
      [2600, 0.05, 0.03],
    ],
  },
  // Your turn: two rising notes.
  turn: {
    wave: 'sine',
    volume: 0.14,
    notes: [
      [523, 0, 0.1],
      [784, 0.1, 0.18],
    ],
  },
  win: {
    wave: 'triangle',
    volume: 0.14,
    notes: [
      [523, 0, 0.12],
      [659, 0.12, 0.12],
      [784, 0.24, 0.12],
      [1047, 0.36, 0.32],
    ],
  },
};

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
    const { wave, notes, volume } = CUES[cue];
    const now = context.currentTime;
    for (const [frequency, start, length] of notes) {
      const at = now + start;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = wave;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume, at + 0.01);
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
