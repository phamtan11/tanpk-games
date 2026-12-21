/**
 * The game's state and actions, shared by its screens. The rules are in src/logic: this class
 * calls them, saves after every action (so a reload carries on where the player was), and
 * reports to the shelf when a week starts and when the run ends.
 */
import type { GameContext, PlayerSettings } from '@tanpk-games/platform';
import { ENDINGS } from '../content/index.ts';
import type { FocusId } from '../content/types.ts';
import {
  act,
  newRun,
  rewind,
  sceneById,
  WEEKS,
  type Decision,
  type Mode,
  type RunState,
} from '../logic/run.ts';
import { parseSave, restore, withRun, withoutRun, type SaveData } from '../logic/save.ts';
import { DAYS, dayOf, MODE_TEXT } from './text.ts';

export type View = 'title' | 'run';

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

export class Session {
  save: SaveData;
  run: RunState | undefined;
  settings: PlayerSettings;
  view: View = $state('title');
  /** The mode picked for the next run. */
  mode: Mode = $state('mentor');
  /** The decision just made: its consequence shows until the player moves on. */
  shown: Decision | undefined = $state.raw();
  /** Read out by screen readers (a polite live region). */
  announcement = $state('');
  /** False until the player first moves between screens: the game doesn't take focus on load. */
  moved = $state(false);
  paused = $state(false);

  readonly #ctx: GameContext;
  readonly #stopListening: () => void;

  constructor(ctx: GameContext) {
    const save = parseSave(ctx.storage.load());
    this.save = $state.raw(save);
    this.run = $state.raw(save.run ? restore(save.run) : undefined);
    if (this.run) this.mode = this.run.mode;
    this.settings = $state.raw(ctx.getSettings());
    this.#ctx = ctx;
    this.#stopListening = ctx.onSettingsChange((settings) => {
      this.settings = settings;
    });
  }

  get mentor(): boolean {
    return this.run?.mode === 'mentor';
  }

  /** A run that can be carried on: started and not yet ended. */
  get inProgress(): boolean {
    return this.run !== undefined && this.run.phase !== 'ended';
  }

  show(view: View): void {
    this.view = view;
    this.moved = true;
  }

  /** A new run in the chosen mode. Replaces the run in progress. */
  start(): void {
    this.shown = undefined;
    this.#commit(newRun(newSeed(), this.mode), withoutRun(this.save));
    this.#report();
    this.show('run');
  }

  continueRun(): void {
    if (!this.run) return;
    this.show('run');
  }

  pickFocus(focus: FocusId): void {
    if (this.paused || this.run?.phase !== 'focus') return;
    this.#commit(act(this.run, { type: 'focus', focus }));
    this.moved = true;
  }

  choose(choiceId: string): void {
    const run = this.run;
    if (this.paused || this.shown || run?.phase !== 'scene') return;
    const next = act(run, { type: 'choose', choice: choiceId });
    this.shown = next.decisions.at(-1);
    this.#commit(next);
    this.moved = true;
  }

  /** From a consequence to the next decision, or to Friday. */
  next(): void {
    if (this.paused || !this.shown) return;
    this.shown = undefined;
    this.announcement = '';
  }

  /** From the Friday retro to next Monday, or to the end of the run. */
  nextWeek(): void {
    const run = this.run;
    if (this.paused || this.shown || run?.phase !== 'friday') return;
    this.#commit(act(run, { type: 'next' }));
    this.#report();
    this.moved = true;
  }

  /**
   * "What if": the run goes back to just before one of its decisions, with the same team and
   * the same luck, to choose again. The endings found are kept.
   */
  replayFrom(decision: number): void {
    const run = this.run;
    if (this.paused || !run) return;
    const scene = sceneById(run.decisions[decision]?.sceneId ?? '');
    const rewound = rewind(run, decision);
    this.shown = undefined;
    this.#commit(rewound);
    this.#report();
    this.announcement = `Back to week ${rewound.week}, ${DAYS[dayOf(scene.time)]}. Choose again.`;
    this.show('run');
  }

  pause(): void {
    this.paused = true;
    this.#persist();
  }

  resume(): void {
    this.paused = false;
  }

  destroy(): void {
    this.#stopListening();
  }

  /** "Week 2 of 3, Mentor mode", or the ending: the line on the player's shelf. */
  #report(): void {
    const run = this.run;
    if (!run) return;
    const mode = `${MODE_TEXT[run.mode].name} mode`;
    const ending = ENDINGS.find((e) => e.id === run.ending);
    this.#ctx.report(
      ending
        ? { completed: true, summary: `${ending.title}, ${mode}` }
        : { completed: false, summary: `Week ${run.week} of ${WEEKS}, ${mode}` },
    );
  }

  #commit(run: RunState, save: SaveData = this.save): void {
    this.run = run;
    this.save = withRun(save, run);
    this.#persist();
  }

  #persist(): void {
    this.#ctx.storage.save(this.save);
  }
}
