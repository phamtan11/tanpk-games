/**
 * The table's state and actions, shared by its screens (docs/poker-concept.md, Feedback). The
 * rules are in src/logic: this class calls them, and runs the one queue that moves a hand on, so
 * a hand can't advance twice. It saves after every action, reports to the shelf, paces the
 * opponents, says each action in the live region and plays the sounds. Pausing stops the queue.
 */
import type { GameContext, PlayerSettings } from '@tanpk-games/platform';
import { act, legalise, type Acted } from '../logic/ai/decide.ts';
import { emptyReads, readHand, type Reads } from '../logic/ai/reads.ts';
import { cardName } from '../logic/cards.ts';
import { dealtText, summarise, type Summary } from '../logic/explain.ts';
import { apply, legalActions, type Action, type Hand, type Legal } from '../logic/hand.ts';
import { SEAT_COUNT, SEATS, STYLES, YOU } from '../logic/players.ts';
import {
  parseSave,
  report,
  resume,
  withAction,
  withDealt,
  withDifficulty,
  withHowToSeen,
  withLeave,
  withNewSession,
  withSpeed,
  withStatsReset,
  withTopUp,
  type SaveData,
  type Speed,
} from '../logic/save.ts';
import { BUY_IN, deal, type Difficulty, type Session as TableSession } from '../logic/session.ts';
import type { SessionRecord } from '../logic/stats.ts';
import { actionText } from '../logic/words.ts';
import { tableRandom, type TableRandom } from './random.ts';
import { Sound } from './sound.ts';
import { today } from './today.ts';

export type Screen = 'title' | 'how' | 'table' | 'stats' | 'over';

const fmt = (n: number) => n.toLocaleString('en');

/** How long an opponent takes to act, in milliseconds (docs/poker-concept.md, Screens). */
const PACE: Record<Speed, readonly [number, number]> = { normal: [600, 1200], fast: [200, 200] };

export class Session {
  save: SaveData;
  settings: PlayerSettings;
  screen: Screen = $state('title');
  /** The hand on the table: in play, or over and summed up until Next hand. */
  hand: Hand | undefined = $state.raw();
  /** The summary once the hand is over. */
  summary: Summary | undefined = $state.raw();
  /** The raise panel is open, with this amount. */
  raising = $state(false);
  amount = $state(0);
  /** Focus goes back to the Raise button once the panel closes. */
  raiseClosed = $state(false);
  menuOpen = $state(false);
  /** Read out by screen readers (a polite live region). */
  announcement = $state('');
  /** Shown above the table and on the title card: a hand left in the middle, a buy-in. */
  notice = $state('');
  /** False until the player first moves between screens: the game doesn't take focus on load. */
  moved = $state(false);
  /** How to play was opened by New session, so it ends with a button to start. */
  startsAfterHow = $state(false);
  /** The difficulty the hand on the table is played at: a change applies from the next hand. */
  handDifficulty: Difficulty = $state('normal');
  /** The session just left, for the session summary. */
  ended: SessionRecord | undefined = $state.raw();

  readonly #ctx: GameContext;
  readonly #sound: Sound;
  readonly #random: TableRandom;
  readonly #stopListening: () => void;
  /** The opponents' decisions in this hand, for the summary's reasons. */
  #decisions: Acted[] = [];
  /** Hard opponents' reads on each seat, this session. */
  #reads: Reads = emptyReads(SEAT_COUNT);
  /** Words waiting for the live region: at Fast speed, actions between your turns go together. */
  #said: string[] = [];
  #timer: ReturnType<typeof setTimeout> | undefined;
  #paused = false;

  constructor(ctx: GameContext) {
    const { save, forfeited } = resume(parseSave(ctx.storage.load()));
    this.save = $state.raw(save);
    this.settings = $state.raw(ctx.getSettings());
    this.#ctx = ctx;
    this.#stopListening = ctx.onSettingsChange((settings) => {
      this.settings = settings;
    });
    this.#sound = new Sound(() => this.settings.sound);
    this.#random = tableRandom();
    if (forfeited !== null) {
      this.notice = forfeited
        ? `You left the last hand in the middle, so it counted as a fold: the ${fmt(forfeited)} chips you had put in went to the table.`
        : 'You left the last hand in the middle, so it counted as a fold.';
      // The hand is settled: save that now, so the next load doesn't settle it again.
      this.#persist();
    }
    this.#report();
  }

  get table(): TableSession | undefined {
    return this.save.session;
  }

  /** The hand is still being played. */
  get playing(): boolean {
    return this.hand !== undefined && this.hand.result === null;
  }

  /** What you may do, on your turn. */
  get legal(): Legal | null {
    const hand = this.hand;
    return hand && hand.toAct === YOU ? legalActions(hand) : null;
  }

  /** You can top up between hands, with less than 1,000. */
  get canTopUp(): boolean {
    const table = this.table;
    return !!table && !this.playing && table.stacks[YOU]! < BUY_IN;
  }

  /** The hand is over and you have no chips: buy in again, or leave. */
  get broke(): boolean {
    return !this.playing && (this.table?.stacks[YOU] ?? 1) <= 0;
  }

  show(screen: Screen): void {
    if (screen === 'how' && !this.save.howToSeen) this.#commit(withHowToSeen(this.save));
    if (screen !== 'how') this.startsAfterHow = false;
    this.menuOpen = false;
    this.raising = false;
    this.screen = screen;
    this.moved = true;
    if (screen === 'table') this.#step();
    else this.#stop();
  }

  /** Back to the table, or to the title card when there's no session. */
  back(): void {
    this.show(this.table ? 'table' : 'title');
  }

  /** Continue: the hand on the table, or the next one. */
  continueSession(): void {
    if (!this.table) return;
    this.#sound.unlock();
    if (this.broke) {
      this.show('table');
      return;
    }
    if (!this.hand || this.hand.result) this.#dealNext();
    this.show('table');
  }

  /** A new session, leaving the current one. How to play comes first, once. */
  newSession(): void {
    this.#sound.unlock();
    if (!this.save.howToSeen) {
      this.show('how');
      this.startsAfterHow = true;
      return;
    }
    this.#stop();
    this.#commit(withNewSession(this.save, today()));
    this.#reads = emptyReads(SEAT_COUNT);
    this.notice = '';
    this.hand = undefined;
    this.#dealNext();
    this.show('table');
    this.#report();
  }

  /** Leave the table: a hand in play counts as a fold. */
  leave(): void {
    this.#stop();
    const before = this.save.stats.history[0];
    this.#commit(withLeave(this.save));
    this.hand = undefined;
    this.summary = undefined;
    this.notice = '';
    const record = this.save.stats.history[0];
    this.ended = record !== before ? record : undefined;
    this.#report();
    this.show(this.ended ? 'over' : 'title');
  }

  setDifficulty(difficulty: Difficulty): void {
    this.#commit(withDifficulty(this.save, difficulty));
  }

  setSpeed(speed: Speed): void {
    this.#commit(withSpeed(this.save, speed));
  }

  resetStats(): void {
    this.#commit(withStatsReset(this.save));
    this.announcement = 'Your statistics are reset.';
  }

  /** Top up to 1,000, between hands. */
  topUp(): void {
    if (!this.canTopUp) return;
    this.#commit(withTopUp(this.save));
    this.menuOpen = false;
    this.#say('You top up to 1,000 chips.');
    this.#flush();
    this.#report();
  }

  /** Out of chips: buy in again for 1,000, and play the next hand. */
  buyIn(): void {
    if (!this.broke) return;
    this.#commit(withTopUp(this.save));
    this.#sound.unlock();
    this.#dealNext(`You buy in again for ${fmt(BUY_IN)} chips.`);
    this.#step();
  }

  /** Next hand, once the summary is up. */
  nextHand(): void {
    if (this.playing || this.broke || !this.table) return;
    this.#sound.unlock();
    this.#dealNext();
    this.#step();
  }

  fold(): void {
    if (this.legal?.fold) this.#yourAction({ kind: 'fold' });
  }

  /** C: check, or call. */
  checkOrCall(): void {
    const legal = this.legal;
    if (legal?.check) this.#yourAction({ kind: 'check' });
    else if (legal?.call !== null && legal?.call !== undefined) this.#yourAction({ kind: 'call' });
  }

  allIn(): void {
    if (this.legal?.allIn !== null && this.legal?.allIn !== undefined) {
      this.#yourAction({ kind: 'all-in' });
    }
  }

  /** R: the raise panel, or all in when the only raise left is all in. */
  openRaise(): void {
    const legal = this.legal;
    const range = legal?.bet ?? legal?.raise;
    if (!range) {
      this.allIn();
      return;
    }
    this.amount = range.min;
    this.raiseClosed = false;
    this.raising = true;
  }

  closeRaise(): void {
    if (!this.raising) return;
    this.raising = false;
    this.raiseClosed = true;
  }

  /** Sets the raise amount, kept between the least raise and all in. */
  setAmount(amount: number): void {
    const legal = this.legal;
    const range = legal?.bet ?? legal?.raise;
    if (!range || !Number.isFinite(amount)) return;
    this.amount = Math.min(range.max, Math.max(range.min, Math.round(amount)));
  }

  confirmRaise(): void {
    const legal = this.legal;
    if (!this.raising || !legal) return;
    const range = legal.bet ?? legal.raise;
    if (!range) return;
    const action: Action =
      this.amount >= range.max
        ? { kind: 'all-in' }
        : { kind: legal.bet ? 'bet' : 'raise', to: this.amount };
    this.raising = false;
    this.raiseClosed = true;
    this.#yourAction(action);
  }

  pause(): void {
    this.#paused = true;
    this.#stop();
    this.#sound.suspend();
    this.#persist();
  }

  resume(): void {
    this.#paused = false;
    this.#sound.resume();
    this.#step();
  }

  destroy(): void {
    this.#stop();
    this.#sound.close();
    this.#stopListening();
  }

  /** Deals the next hand. `notice` replaces the last one, with any opponent's buy-in after it. */
  #dealNext(notice = ''): void {
    const table = this.table;
    if (!table) return;
    const dealt = deal(table, this.#random.deals);
    this.#decisions = [];
    this.summary = undefined;
    this.raising = false;
    this.raiseClosed = false;
    this.hand = dealt.hand;
    this.handDifficulty = this.save.difficulty;
    this.#commit(withDealt(this.save, dealt));
    const lines = [`Hand ${dealt.session.hands}.`];
    for (const seat of dealt.rebuys) lines.push(`${SEATS[seat]!.name} buys in again.`);
    lines.push(...dealt.hand.log.map((a) => `${actionText(a)}.`));
    const [a, b] = dealt.hand.holes[YOU]!;
    if (a && b) lines.push(`Your cards: ${cardName(a)} and ${cardName(b)}.`);
    this.#say(lines.join(' '));
    this.#sound.play('card');
    if (dealt.rebuys.length) {
      const names = dealt.rebuys.map((s) => SEATS[s]!.name).join(' and ');
      const verb = dealt.rebuys.length > 1 ? 'buy' : 'buys';
      notice = [notice, `${names} ${verb} in again for ${fmt(BUY_IN)} chips.`].join(' ').trim();
    }
    this.notice = notice;
    this.#report();
    if (dealt.hand.result) this.#finish();
  }

  /** The queue: an opponent acts after a pause, your turn waits for you, and a hand ends. */
  #step(): void {
    this.#stop();
    const hand = this.hand;
    if (!hand || this.#paused || this.screen !== 'table') return;
    if (hand.result) {
      this.#flush();
      return;
    }
    if (hand.toAct === YOU) {
      const legal = legalActions(hand);
      const call = legal?.call;
      this.#say(call ? `Your turn. ${fmt(call)} to call.` : 'Your turn.');
      this.#flush();
      this.#sound.play('turn');
      return;
    }
    // At Fast speed, the actions until your turn are said together.
    if (this.save.speed === 'normal') this.#flush();
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      this.#opponentActs();
    }, this.#pace());
  }

  #stop(): void {
    if (this.#timer !== undefined) clearTimeout(this.#timer);
    this.#timer = undefined;
  }

  #pace(): number {
    if (this.#random.pace !== undefined) return this.#random.pace;
    const [least, most] = PACE[this.save.speed];
    return least + Math.round((most - least) * this.#random.decisions.next());
  }

  #opponentActs(): void {
    const hand = this.hand;
    const seat = hand?.toAct;
    if (!hand || seat === null || seat === undefined || seat === YOU || hand.result) return;
    const scripted = this.#random.scripted();
    let decision: Acted;
    if (scripted) {
      const { action, adjusted } = legalise(legalActions(hand)!, scripted);
      const street = hand.street as Acted['street'];
      decision = { seat, street, action, adjusted, reason: 'hunch', strength: 0, deals: 0 };
    } else {
      const difficulty = this.handDifficulty;
      const profile = { style: STYLES[seat - 1]!, difficulty };
      const options = difficulty === 'hard' ? { reads: this.#reads } : {};
      decision = act(hand, profile, this.#random.decisions, options);
    }
    this.#decisions.push(decision);
    this.#advance(seat, decision.action);
  }

  #yourAction(action: Action): void {
    if (!this.hand || this.hand.toAct !== YOU) return;
    this.raising = false;
    this.#advance(YOU, action);
  }

  /** Applies one action, saves, says it, and moves the queue on. */
  #advance(seat: number, action: Action): void {
    const before = this.hand!;
    const out = apply(before, seat, action);
    if (!out.ok) {
      // Only legal actions are offered, so this would be a bug: say so, and wait.
      this.#say(out.error.message);
      this.#flush();
      return;
    }
    const hand = out.hand;
    this.hand = hand;
    this.#commit(withAction(this.save, hand));
    const lines = hand.log.slice(before.log.length).map((a) => `${actionText(a)}.`);
    const dealt = dealtText(hand, before.board.length);
    if (dealt) lines.push(dealt);
    this.#say(lines.join(' '));
    if (dealt) this.#sound.play('card');
    else if (hand.log.at(-1)!.put > 0) this.#sound.play('chips');
    if (hand.result) this.#finish();
    else this.#step();
  }

  #finish(): void {
    const hand = this.hand!;
    this.#stop();
    this.#reads = readHand(this.#reads, hand.log);
    const summary = summarise(hand, this.#decisions);
    this.summary = summary;
    this.raising = false;
    this.#say([...summary.pots.map((p) => p.text), ...summary.shown].join(' '));
    if (this.table && this.table.stacks[YOU]! <= 0) this.#say('You’re out of chips.');
    this.#flush();
    if (summary.pots.some((p) => p.winners.includes(YOU))) this.#sound.play('win');
    this.#report();
  }

  /** Words for the live region, said at the next pause in the queue. */
  #say(text: string): void {
    if (text) this.#said.push(text);
  }

  #flush(): void {
    if (this.#said.length === 0) return;
    this.announcement = this.#said.join(' ');
    this.#said = [];
  }

  #report(): void {
    const result = report(this.save);
    if (result) this.#ctx.report(result);
  }

  #commit(save: SaveData): void {
    this.save = save;
    this.#persist();
  }

  #persist(): void {
    this.#ctx.storage.save(this.save);
  }
}
