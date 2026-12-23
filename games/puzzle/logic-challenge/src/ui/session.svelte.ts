/**
 * The game's state and actions, shared by its screens. The rules are in src/logic: this class
 * calls them, saves after every step (so a reload carries on mid-round), reports the round to
 * the shelf, and plays the sounds.
 */
import type { GameContext, PlayerSettings } from '@tanpk-games/platform';
import { dailyResult, type DailyResult } from '../logic/daily.ts';
import type { Grid } from '../logic/generator.ts';
import {
  answer,
  currentGrid,
  hintFor,
  isOver,
  levelAt,
  startDaily,
  startRound,
  summarize,
  useHint,
  type Hint,
  type RoundMode,
  type Round,
  type RoundSummary,
} from '../logic/round.ts';
import { RULE_IDS, type RuleId } from '../logic/rules.ts';
import type { Result } from '../logic/scoring.ts';
import {
  dailyDone,
  parseSave,
  report,
  withAnswer,
  withHowToSeen,
  withRound,
  type SaveData,
} from '../logic/save.ts';
import { Sound } from './sound.ts';
import { today } from './today.ts';

export type Screen = 'title' | 'grid' | 'result' | 'how';

/** The grid just answered, shown with its answer until the player moves on. */
export interface Picked {
  readonly grid: Grid;
  readonly pick: number;
  readonly result: Result;
  readonly points: number;
  /** The level of the grid after it, or undefined after the last one. */
  readonly nextLevel: number | undefined;
}

/** A finished round, for the result screen. */
export interface Finished {
  readonly mode: RoundMode;
  readonly summary: RoundSummary;
  /** The best round before this one. Today's grids don't count. */
  readonly previousBest: number;
  /** Rules found for the first time in this round. */
  readonly newRules: readonly RuleId[];
  /** Today's grids: the result to share. */
  readonly daily: DailyResult | undefined;
}

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

export class Session {
  save: SaveData;
  settings: PlayerSettings;
  screen: Screen = $state('title');
  /** After a pick, until "Next grid". */
  picked: Picked | undefined = $state.raw();
  finished: Finished | undefined = $state.raw();
  /** Read out by screen readers (a polite live region). */
  announcement = $state('');
  /** False until the player first moves between screens: the game doesn't take focus on load. */
  moved = $state(false);
  /** How to play was opened by Play, so it ends with a button to start. */
  startsAfterHow: RoundMode | undefined = $state();

  readonly #ctx: GameContext;
  readonly #sound: Sound;
  readonly #stopListening: () => void;
  /** The rules found when the round began, to tell which are new at its end. */
  #foundBefore: readonly RuleId[] = [];
  /** Set by the last pick of a round, and shown after "See how you did". */
  #ending: Finished | undefined;

  constructor(ctx: GameContext) {
    this.save = $state.raw(parseSave(ctx.storage.load()));
    this.settings = $state.raw(ctx.getSettings());
    this.#ctx = ctx;
    this.#stopListening = ctx.onSettingsChange((settings) => {
      this.settings = settings;
    });
    this.#sound = new Sound(() => this.settings.sound);
  }

  /** The round in progress, if there is one: a finished round stays saved but isn't. */
  get round(): Round | undefined {
    const round = this.save.round;
    return round && !isOver(round) ? round : undefined;
  }

  /** The grid on screen: the one just answered, or the one to answer. */
  get grid(): Grid | undefined {
    if (this.picked) return this.picked.grid;
    return this.round ? currentGrid(this.round) : undefined;
  }

  /** The hint on the grid being played, once the player has asked for it. */
  get hint(): Hint | undefined {
    const round = this.save.round;
    return !this.picked && round?.hinted && this.grid ? hintFor(this.grid) : undefined;
  }

  /** Today's result, once today's grids are finished. */
  get todayDone(): DailyResult | undefined {
    return dailyDone(this.save, today());
  }

  /** The game's detail page, for the share text. */
  get shareUrl(): string {
    return this.#ctx.shareUrl;
  }

  show(screen: Screen): void {
    if (screen === 'how' && !this.save.howToSeen) this.#commit(withHowToSeen(this.save));
    if (screen !== 'how') this.startsAfterHow = undefined;
    this.screen = screen;
    this.moved = true;
  }

  /** A new round, or today's grids. Replaces a round in progress. How to play comes first, once. */
  play(mode: RoundMode): void {
    this.#sound.unlock();
    if (!this.save.howToSeen) {
      this.show('how');
      this.startsAfterHow = mode;
      return;
    }
    const round = mode === 'daily' ? startDaily(today()) : startRound(newSeed());
    this.#begin(round);
  }

  continueRound(): void {
    if (!this.round) return;
    this.#sound.unlock();
    this.#foundBefore = this.save.found;
    this.picked = undefined;
    this.announcement = '';
    this.show('grid');
  }

  /** Shows one rule and crosses off the pieces that break it. The grid then scores half. */
  useHint(): void {
    const round = this.round;
    if (!round || round.hinted || this.picked || this.screen !== 'grid') return;
    this.#commit(withRound(this.save, useHint(round)));
    const hint = this.hint;
    if (hint) {
      const pieces = hint.crossed.map((i) => i + 1).join(' and ');
      this.announcement = `Hint: ${hint.text} Pieces ${pieces} are crossed off.`;
    }
  }

  /** Picks piece `pick` (0–3) for the gap. */
  pick(pick: number): void {
    const round = this.round;
    if (!round || this.picked || this.screen !== 'grid') return;
    const answered = answer(round, pick);
    if (!answered) return;
    const bestBefore = this.save.best;
    this.#commit(withAnswer(this.save, answered));
    const over = isOver(answered.round);
    this.#ending = over ? this.#ended(answered.round, bestBefore) : undefined;
    const level = levelAt(round, round.results.length);
    const nextLevel = over ? undefined : levelAt(answered.round, answered.round.results.length);
    this.picked = {
      grid: answered.grid,
      pick,
      result: answered.result,
      points: answered.points,
      nextLevel,
    };
    this.announcement = '';
    this.#ctx.report(report(answered.round));
    if (answered.result === 'wrong') this.#sound.play('wrong');
    else if (nextLevel !== undefined && nextLevel > level) this.#sound.play('level');
    else this.#sound.play('right');
  }

  /** "Next grid", or the result after the last one. */
  next(): void {
    if (!this.picked) return;
    this.picked = undefined;
    if (this.#ending) {
      this.finished = this.#ending;
      this.#ending = undefined;
      this.#sound.play('end');
      this.show('result');
      return;
    }
    const round = this.round;
    if (round) {
      const index = round.results.length;
      this.announcement = `Grid ${index + 1}, level ${levelAt(round, index)}.`;
    }
  }

  pause(): void {
    this.#sound.suspend();
    this.#persist();
  }

  resume(): void {
    this.#sound.resume();
  }

  destroy(): void {
    this.#sound.close();
    this.#stopListening();
  }

  #begin(round: Round): void {
    this.#foundBefore = this.save.found;
    this.picked = undefined;
    this.announcement = '';
    this.#commit(withRound(this.save, round));
    this.#ctx.report(report(round));
    this.show('grid');
  }

  #ended(round: Round, bestBefore: number): Finished {
    return {
      mode: round.mode,
      summary: summarize(round),
      previousBest: bestBefore,
      newRules: RULE_IDS.filter(
        (id) => this.save.found.includes(id) && !this.#foundBefore.includes(id),
      ),
      daily: dailyResult(round),
    };
  }

  #commit(save: SaveData): void {
    this.save = save;
    this.#persist();
  }

  #persist(): void {
    this.#ctx.storage.save(this.save);
  }
}
