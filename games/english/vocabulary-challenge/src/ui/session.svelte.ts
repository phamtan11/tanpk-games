/**
 * The game's state and actions, shared by its screens. The rules are in src/logic: this class
 * calls them, saves after every step (so a reload carries on mid-round), reports the round to
 * the shelf, and runs the Sprint timer and the sound.
 */
import type { GameContext, PlayerSettings } from '@tanpk-games/platform';
import { findPack, packs } from '../content/index.ts';
import type { Pack, Word, WordSet } from '../content/types.ts';
import { DAILY_ID, dailySet } from '../logic/daily.ts';
import { dayOf } from '../logic/dates.ts';
import { isLastPrompt, type Prompt, type Round } from '../logic/round.ts';
import {
  advance,
  begin,
  beginDaily,
  finish,
  parseSave,
  respond,
  type Finished,
  type SaveData,
} from '../logic/save.ts';
import { SPRINT_SECONDS, type Mode } from '../logic/scoring.ts';
import { Countdown } from './countdown.ts';
import { Sound } from './sound.ts';
import { wordById } from './words.ts';

export type Screen = 'title' | 'round' | 'summary' | 'how' | 'review';

export const SPRINT_MS = SPRINT_SECONDS * 1000;
/** In Sprint, screen readers hear "5 seconds left" once a word. */
const WARN_AT_MS = 5000;
/** The streaks that raise the multiplier get their own sound. */
const STREAK_STEPS = [4, 8];

const today = () => dayOf(new Date());
/** A daily round's words come from every pack. */
const everyWord = dailySet(packs);
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

export class Session {
  save: SaveData;
  settings: PlayerSettings;
  screen: Screen = $state('title');
  /** The last round's results, for the summary screen. */
  finished: Finished | undefined = $state.raw();
  /** The option picked for the current answer: null when the Sprint timer ran out. */
  picked: number | null | undefined = $state();
  /** The Vietnamese hint was shown before answering. */
  peeked = $state(false);
  msLeft = $state(SPRINT_MS);
  paused = $state(false);
  /** Read out by screen readers (a polite live region). */
  announcement = $state('');
  /** False until the player first moves between screens: the game doesn't take focus on load. */
  moved = $state(false);

  readonly #ctx: GameContext;
  readonly #countdown: Countdown;
  readonly #sound: Sound;
  readonly #stopListening: () => void;
  #warned = false;

  constructor(ctx: GameContext) {
    this.save = $state.raw(parseSave(ctx.storage.load(), packs));
    this.settings = $state.raw(ctx.getSettings());
    this.#ctx = ctx;
    this.#stopListening = ctx.onSettingsChange((settings) => {
      this.settings = settings;
    });
    this.#sound = new Sound(() => this.settings.sound);
    this.#countdown = new Countdown(
      (left) => this.#tick(left),
      () => this.pick(null),
    );
  }

  get round(): Round | undefined {
    return this.save.round;
  }

  /** The pack of the round in progress, or else the one chosen. */
  get pack(): Pack {
    return findPack(this.save.round?.packId ?? this.save.choice.packId) ?? (packs[0] as Pack);
  }

  /** The words the round in progress draws from: its pack, or every pack for a daily round. */
  get words(): WordSet {
    return this.round?.packId === DAILY_ID ? everyWord : this.pack;
  }

  /** The game's detail page, for the share text. */
  get shareUrl(): string {
    return this.#ctx.shareUrl;
  }

  get prompt(): Prompt | undefined {
    return this.round?.prompts[this.round.index];
  }

  /** The word being asked. */
  get word(): Word | undefined {
    return this.round ? wordById(this.round.question.wordId) : undefined;
  }

  /** Sprint times first tries only: practice has no points to race for. */
  get timed(): boolean {
    return this.round?.mode === 'sprint' && this.prompt?.retry === false;
  }

  get vietnamese(): boolean {
    return this.settings.hintLanguage === 'vi';
  }

  setVietnamese(on: boolean): void {
    this.#ctx.updateSettings({ hintLanguage: on ? 'vi' : 'none' });
  }

  choose(packId: string, mode: Mode): void {
    this.#commit({ ...this.save, choice: { packId, mode } });
  }

  show(screen: Screen): void {
    this.screen = screen;
    this.moved = true;
  }

  /** A new round with the chosen pack and mode. Replaces a round in progress. */
  start(): void {
    const { packId, mode } = this.save.choice;
    const pack = findPack(packId) ?? this.pack;
    this.#sound.unlock();
    this.#commit(begin(this.save, pack, mode, today(), newSeed()));
    this.show('round');
    this.#beginPrompt();
  }

  /** Today's daily challenge. Replaces a round in progress, like start(). */
  startDaily(): void {
    this.#sound.unlock();
    this.#commit(beginDaily(this.save, packs, today()));
    this.show('round');
    this.#beginPrompt();
  }

  continueRound(): void {
    if (!this.round) return;
    this.#sound.unlock();
    this.show('round');
    this.#beginPrompt();
  }

  peek(): void {
    if (this.round && !this.round.answered) this.peeked = true;
  }

  /** Answers the current prompt with option `choice`, or null when the timer ran out. */
  pick(choice: number | null): void {
    const round = this.round;
    if (!round || round.answered || this.paused || this.screen !== 'round') return;
    const msLeft = this.timed ? this.#countdown.left : 0;
    this.#countdown.stop();
    const { save, outcome } = respond(
      this.save,
      this.words,
      { choice, msLeft, usedHint: this.peeked },
      today(),
    );
    this.picked = choice;
    this.#commit(save);
    const streak = save.round?.streak ?? 0;
    if (!outcome.correct) this.#sound.play('wrong');
    else if (!outcome.retry && STREAK_STEPS.includes(streak)) this.#sound.play('streak');
    else this.#sound.play('right');
  }

  /** "Next word", or the summary after the last one. */
  next(): void {
    const round = this.round;
    if (!round?.answered || this.paused) return;
    if (isLastPrompt(round)) {
      this.#finish();
      return;
    }
    this.#commit(advance(this.save, this.words));
    this.#beginPrompt();
  }

  pause(): void {
    this.paused = true;
    this.#countdown.pause();
    this.#sound.suspend();
    this.#persist();
  }

  resume(): void {
    this.paused = false;
    this.#countdown.resume();
    this.#sound.resume();
  }

  destroy(): void {
    this.#countdown.stop();
    this.#sound.close();
    this.#stopListening();
  }

  #finish(): void {
    const finished = finish(this.save);
    const what = finished.daily ? 'Daily challenge' : this.pack.title;
    this.finished = finished;
    this.#commit(finished.save);
    const { summary } = finished;
    this.#ctx.report({
      completed: true,
      score: summary.score,
      summary: `${summary.correct} of ${summary.total}, ${what}`,
    });
    this.#sound.play('end');
    this.show('summary');
  }

  #beginPrompt(): void {
    this.peeked = false;
    this.picked = undefined;
    this.announcement = '';
    this.#warned = false;
    if (this.timed && !this.round?.answered) {
      this.msLeft = SPRINT_MS;
      this.#countdown.start(SPRINT_MS);
    } else {
      this.#countdown.stop();
    }
  }

  #tick(left: number): void {
    this.msLeft = left;
    if (!this.#warned && left <= WARN_AT_MS && left > 0) {
      this.#warned = true;
      this.announcement = '5 seconds left';
    }
  }

  #commit(save: SaveData): void {
    this.save = save;
    this.#persist();
  }

  #persist(): void {
    this.#ctx.storage.save(this.save);
  }
}
