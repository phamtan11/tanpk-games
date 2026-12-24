/**
 * The game's state and actions, shared by its screens. The rules are in src/logic: this class
 * calls them, saves after every step (so a reload carries on where the player was), reports the
 * reign to the shelf, and plays the sounds. docs/design/kingdom-screen-specifications.md.
 */
import type { GameContext, PlayerSettings } from '@tanpk-games/platform';
import {
  MEASURES,
  NEIGHBOUR_IDS,
  type Measure,
  type Measures,
  type NeighbourId,
} from '../content/types.ts';
import { stabilityWord } from '../logic/kingdom.ts';
import { measureText, seasonLabel } from '../logic/present.ts';
import { apply, current, draftPolicy, eventById, start, type ReignState } from '../logic/reign.ts';
import {
  parseSave,
  report,
  restore,
  withDraft,
  withHowToSeen,
  withLetterKeys,
  withoutDraft,
  withoutReign,
  withReign,
  withView,
  type SaveData,
  type SavedView,
} from '../logic/save.ts';
import { willTrade, type ArmyLevel, type Policy, type Tax } from '../logic/season.ts';
import { Sound } from './sound.ts';

export type View = SavedView | 'reign';
export type Dialog = 'how' | 'year';

/** The decree just sealed, shown with the realm as it now stands until "Next matter". */
export interface Sealed {
  readonly event: string;
  readonly option: string;
  readonly before: Measures;
  readonly after: Measures;
  /** The season's last matter: next comes the adjourned council. */
  readonly last: boolean;
}

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

const diff = (before: Measures, after: Measures): Partial<Record<Measure, number>> =>
  Object.fromEntries(MEASURES.map((m) => [m, after[m] - before[m]]));

/** "Gold down 150, food up 3 months." */
function told(changes: Partial<Record<Measure, number>>): string {
  const parts = MEASURES.filter((m) => changes[m]).map((m) => {
    const v = changes[m]!;
    const unit = m === 'food' ? (Math.abs(v) === 1 ? ' month' : ' months') : '';
    return `${m} ${v > 0 ? 'up' : 'down'} ${Math.abs(v).toLocaleString('en-GB')}${unit}`;
  });
  if (parts.length === 0) return 'Nothing changes yet.';
  const text = parts.join(', ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

export class Session {
  save: SaveData;
  settings: PlayerSettings;
  screen: 'title' | 'game' = $state('title');
  reign: ReignState | undefined = $state.raw();
  view: View = $state('realm');
  /** The season's policy as the player is setting it. */
  draft: Policy = $state.raw({
    tax: 'fair',
    army: 'hold',
    trade: { sael: true, kerrowan: false, dunmarch: false },
  });
  /** The option drafted as a decree, before the seal. */
  chosen: string | undefined = $state();
  sealed: Sealed | undefined = $state.raw();
  /** "Set the season's policy" was pressed: the next step is to end the season. */
  policyStep = $state(false);
  dialog: Dialog | undefined = $state();
  /** The change to each measure from the last step, shown in the kingdom bar. */
  changes: Partial<Record<Measure, number>> = $state.raw({});
  /** Read out by screen readers (a polite live region). */
  announcement = $state('');
  /** False until the player first moves: the game doesn't take focus on load. */
  moved = $state(false);

  readonly #ctx: GameContext;
  readonly #sound: Sound;
  readonly #stopListening: () => void;

  constructor(ctx: GameContext) {
    this.#ctx = ctx;
    this.save = $state.raw(parseSave(ctx.storage.load()));
    this.settings = $state.raw(ctx.getSettings());
    this.#stopListening = ctx.onSettingsChange((settings) => {
      this.settings = settings;
    });
    this.#sound = new Sound(() => this.settings.sound);
    const saved = this.save.reign ? restore(this.save.reign) : undefined;
    if (saved) {
      this.reign = saved;
      this.draft = this.save.draft ?? draftPolicy(saved);
    }
  }

  /** A reign that can be continued from the title card. */
  get saved(): ReignState | undefined {
    return this.reign && this.reign.phase !== 'ended' ? this.reign : undefined;
  }

  get letterKeys(): boolean {
    return !this.save.letterKeysOff;
  }

  /** The council's next matter, while one is before it and nothing is sealed. */
  get matter() {
    return this.reign && !this.sealed ? current(this.reign) : null;
  }

  /** The council can be opened: a matter is due, or a decree was just sealed. */
  get councilOpen(): boolean {
    return this.reign?.phase === 'council' || this.sealed !== undefined;
  }

  // The title card

  begin(): void {
    this.#sound.unlock();
    const reign = start(newSeed());
    this.reign = reign;
    this.draft = draftPolicy(reign);
    this.#reset();
    this.#commit(withReign(withoutReign(this.save), reign));
    this.#ctx.report(report(reign));
    this.screen = 'game';
    this.go('realm');
    if (!this.save.howToSeen) this.openDialog('how');
  }

  continueReign(): void {
    const reign = this.reign;
    if (!reign) return;
    this.#sound.unlock();
    this.#reset();
    this.screen = 'game';
    if (reign.phase === 'ended') this.go('reign');
    else if (reign.phase === 'year') {
      this.go('chronicle');
      this.openDialog('year');
    } else {
      // A policy being set when the page closed: the next step is still to end the season.
      this.policyStep = reign.phase === 'policy' && this.save.draft !== undefined;
      const view = this.save.view ?? 'realm';
      this.go(view === 'council' && reign.phase !== 'council' ? 'realm' : view);
    }
  }

  toTitle(): void {
    this.dialog = undefined;
    this.screen = 'title';
    this.moved = true;
  }

  // Moving around

  go(view: View): void {
    if (view === 'council' && !this.councilOpen) return;
    if (view === 'reign' && this.reign?.phase !== 'ended') return;
    this.view = view;
    this.moved = true;
    if (view !== 'reign') this.#commit(withView(this.save, view));
  }

  openDialog(dialog: Dialog): void {
    if (dialog === 'how' && !this.save.howToSeen) this.#commit(withHowToSeen(this.save));
    this.dialog = dialog;
  }

  closeDialog(): void {
    this.dialog = undefined;
  }

  setLetterKeys(on: boolean): void {
    this.#commit(withLetterKeys(this.save, on));
  }

  // The council

  choose(option: string): void {
    const matter = this.matter;
    if (!matter || !matter.event.options.some((o) => o.id === option)) return;
    this.chosen = option;
  }

  /** "Change my choice", or Escape: back to the options. */
  unchoose(): boolean {
    if (this.chosen === undefined) return false;
    this.chosen = undefined;
    return true;
  }

  seal(): void {
    const reign = this.reign;
    const option = this.chosen;
    const matter = this.matter;
    if (!reign || option === undefined || !matter) return;
    const before = reign.kingdom.measures;
    const next = apply(reign, { type: 'decide', option });
    this.reign = next;
    this.chosen = undefined;
    this.sealed = {
      event: matter.event.id,
      option,
      before,
      after: next.kingdom.measures,
      last: next.phase !== 'council',
    };
    this.changes = diff(before, next.kingdom.measures);
    this.#commit(withReign(this.save, next));
    this.#ctx.report(report(next));
    this.#sound.play('seal');
    const stability = next.kingdom.measures.stability;
    this.announcement = `Sealed. ${told(this.changes)} Stability ${stability}, ${stabilityWord(stability)}.`;
  }

  /** After the seal: the next matter, or the adjourned council. */
  nextMatter(): void {
    this.sealed = undefined;
    this.announcement = '';
  }

  // The season's policy

  toPolicy(): void {
    this.policyStep = true;
    this.go('treasury');
  }

  setTax(tax: Tax): void {
    this.#setDraft({ ...this.draft, tax });
  }

  setArmy(army: ArmyLevel): void {
    this.#setDraft({ ...this.draft, army });
  }

  setTrade(id: NeighbourId, open: boolean): void {
    this.#setDraft({ ...this.draft, trade: { ...this.draft.trade, [id]: open } });
  }

  /** Whether a neighbour's trade switch can change: it must agree, and no matter may be deciding it. */
  canTrade(id: NeighbourId): boolean {
    const reign = this.reign;
    if (!reign) return false;
    if (!reign.kingdom.trade[id] && !willTrade(reign.kingdom, id)) return false;
    return !this.tradeInCouncil(id);
  }

  /** A matter still before the council this season would change trade with this neighbour. */
  tradeInCouncil(id: NeighbourId): boolean {
    const reign = this.reign;
    if (!reign || reign.phase !== 'council') return false;
    return reign.plan
      .slice(reign.index)
      .some((eventId) =>
        eventById(eventId).options.some((o) =>
          [o.now, o.ifTrue, o.ifFalse].some((e) => e?.trade?.[id] !== undefined),
        ),
      );
  }

  endSeason(): void {
    const reign = this.reign;
    if (!reign || reign.phase !== 'policy') return;
    const before = reign.kingdom.measures;
    const policy: Policy = {
      ...this.draft,
      trade: Object.fromEntries(
        NEIGHBOUR_IDS.map((id) => [
          id,
          this.canTrade(id) ? this.draft.trade[id] : reign.kingdom.trade[id],
        ]),
      ) as Policy['trade'],
    };
    const ended = reign.season;
    const next = apply(reign, { type: 'end', policy });
    this.reign = next;
    this.draft = draftPolicy(next);
    this.#reset();
    this.changes = diff(before, next.kingdom.measures);
    this.#commit(withReign(withoutDraft(this.save), next));
    this.#ctx.report(report(next));
    const stability = next.kingdom.measures.stability;
    const summary = `${told(this.changes)} Stability ${stability}, ${stabilityWord(stability)}.`;
    if (next.phase === 'ended') {
      this.#sound.play(next.end === 'complete' ? 'reign' : 'fall');
      this.announcement = '';
      this.go('reign');
    } else if (next.phase === 'year') {
      this.#sound.play('page');
      this.announcement = `The year ends. ${summary}`;
      this.go('chronicle');
      this.openDialog('year');
    } else {
      this.#sound.play('page');
      this.announcement = `${seasonLabel(ended)} ends. ${summary} ${seasonLabel(next.season)} begins.`;
      this.go('realm');
    }
  }

  nextYear(): void {
    const reign = this.reign;
    if (!reign || reign.phase !== 'year') return;
    const next = apply(reign, { type: 'next' });
    this.reign = next;
    this.draft = draftPolicy(next);
    this.dialog = undefined;
    this.changes = {};
    this.#commit(withReign(this.save, next));
    this.#ctx.report(report(next));
    this.announcement = `${seasonLabel(next.season)} begins.`;
    this.go('realm');
  }

  /** Ends the reign in progress and begins another. */
  newReign(): void {
    this.dialog = undefined;
    this.begin();
  }

  /** A measure's change as words, for the kingdom bar. */
  changeText(measure: Measure): string {
    const v = this.changes[measure];
    return v ? measureText(measure, v) : '';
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

  #setDraft(draft: Policy): void {
    this.draft = draft;
    this.#commit(withDraft(this.save, draft));
  }

  #reset(): void {
    this.chosen = undefined;
    this.sealed = undefined;
    this.policyStep = false;
    this.dialog = undefined;
    this.changes = {};
    this.announcement = '';
  }

  #commit(save: SaveData): void {
    this.save = save;
    this.#persist();
  }

  #persist(): void {
    this.#ctx.storage.save(this.save);
  }
}
