/**
 * The Sprint timer for one word: counts down on requestAnimationFrame, and can pause and resume
 * (the shell pauses the game when the player pauses or the tab is hidden).
 */
export class Countdown {
  #left = 0;
  #deadline = 0;
  #frame = 0;
  #running = false;

  constructor(
    private readonly onTick: (msLeft: number) => void,
    private readonly onEnd: () => void,
  ) {}

  /** The time left now, in milliseconds. */
  get left(): number {
    return this.#running ? this.#remaining() : this.#left;
  }

  start(ms: number): void {
    this.#halt();
    this.#left = ms;
    this.#run();
  }

  pause(): void {
    if (!this.#running) return;
    this.#left = this.#remaining();
    this.#halt();
  }

  /** Carries on after a pause. Does nothing if the timer was stopped or has run out. */
  resume(): void {
    if (!this.#running && this.#left > 0) this.#run();
  }

  stop(): void {
    this.#halt();
    this.#left = 0;
  }

  #remaining(): number {
    return Math.max(0, this.#deadline - performance.now());
  }

  #run(): void {
    this.#running = true;
    this.#deadline = performance.now() + this.#left;
    this.#frame = requestAnimationFrame(this.#tick);
  }

  #tick = (): void => {
    const left = this.#remaining();
    this.onTick(left);
    if (left > 0) {
      this.#frame = requestAnimationFrame(this.#tick);
      return;
    }
    this.stop();
    this.onEnd();
  };

  #halt(): void {
    cancelAnimationFrame(this.#frame);
    this.#running = false;
  }
}
