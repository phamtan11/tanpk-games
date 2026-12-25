/**
 * The game's state and actions, shared by its screens. The rules are in src/logic: this class
 * calls them, saves, and tells the 3D world what to show. It is the only one that talks to both
 * sides: the screens don't know the world, and the world doesn't know the screens.
 */
import type { GameContext, Language, PlayerSettings } from '@tanpk-games/platform';
import type { AreaId, FragmentId, GateId, LineId } from '../content/ids.ts';
import { texts, type Texts } from '../content/index.ts';
import {
  arrive,
  hear,
  shownOf,
  startOf,
  trailOf,
  use,
  type Did,
  type ThingId,
  type Trail,
} from '../logic/explore.ts';
import { START, go, inWorld, pause, resume, type ActivePhase, type Flow } from '../logic/flow.ts';
import { readingTime } from '../logic/guide.ts';
import { begin, parseSave, type QualitySetting, type SaveData } from '../logic/save.ts';
import type { Lesson, Mark, Place, World, WorldScene, WorldSettings } from '../world/world.ts';

/**
 * - `loading`: its code is on its way, or its first frame is
 * - `lost`: the browser took its graphics memory; it can be made again
 * - `failed`: its code didn't arrive; the page has to be loaded again
 * - `unsupported`: this browser has no WebGL 2
 */
export type WorldState = 'loading' | 'ready' | 'lost' | 'failed' | 'unsupported';

/** Something on the screen for a while. */
export interface Passing {
  /** Seconds it still stays. They only pass while the player walks. */
  left: number;
}
/** A line under the picture. */
export interface Caption extends Passing {
  /** In whichever language is on. */
  readonly say: (t: Texts) => string;
}
/** An area's name, on arriving there. */
export interface Arrival extends Passing {
  readonly area: AreaId;
}

/** What the first minute teaches, in this order. The prompt teaches the key by itself. */
const LESSONS: readonly Lesson[] = ['look', 'walk'];
/** How long an area's name stays, in seconds. */
const NAMED = 4;

export class Session {
  save: SaveData;
  settings: PlayerSettings;
  flow: Flow = $state.raw(START);
  world: WorldState = $state('loading');
  /** Which canvas the world is on. A lost canvas can't be used again, so the next is a new one. */
  canvas = $state(0);
  /** Someone wants to see how fast it runs (Speed.svelte). Never on the live site. */
  readonly measured = __TANPK_PREVIEW__ && location.hash === '#speed';
  /** False until the player first moves: the game doesn't take focus on load. */
  moved = $state(false);
  /** What the player has done since the page loaded, of what the first minute teaches. */
  learned: readonly Lesson[] = $state.raw([]);
  readonly t = $derived.by(() => texts(this.settings.language));
  /** What's on the screen. A pause doesn't change it: the play page's menu opens over it. */
  readonly shown = $derived.by(() => this.flow.before ?? this.flow.phase);
  /** The walk is waiting for a picture: it was lost, or it's being made again. */
  readonly stopped = $derived.by(() => inWorld(this.flow) && this.world !== 'ready');

  /** The walk is on, and the scene takes the keys. */
  readonly walking = $derived.by(() => this.flow.phase === 'exploring');
  /** The one thing to tell someone who's new here. */
  readonly hint = $derived.by(
    () =>
      LESSONS.find((one) => !this.learned.includes(one)) ??
      (this.save.chapter?.fragments.length === 0 && this.save.chapter.area === 'shore'
        ? ('light' as const)
        : undefined),
  );

  /** The one thing that can be used now. */
  near: ThingId | undefined = $state();
  /** The fragment in the player's hands: its card is open. */
  held: FragmentId | undefined = $state();
  /** The gate that's opening before their eyes. */
  watching: GateId | undefined = $state();
  /** Where the Guide is, out of sight. */
  mark: Mark | undefined = $state.raw();
  arrival: Arrival | undefined = $state.raw();
  /** What the Guide is saying, and what there is to say about something the player did. */
  guiding: Caption | undefined = $state.raw();
  telling: Caption | undefined = $state.raw();
  /** One line at a time. What the player asked about comes first: the Guide waits. */
  readonly caption = $derived.by(() => this.telling ?? this.guiding);

  readonly #ctx: GameContext;
  readonly #stopListening: () => void;
  #world: World | undefined;
  /** Where the Wanderer was when the picture was lost. */
  #place: Place | undefined;
  /** The walk, with what isn't saved of it. */
  #trail: Trail;
  /** The play page has paused the game. */
  #held = false;

  constructor(ctx: GameContext) {
    this.#ctx = ctx;
    this.save = $state.raw(parseSave(ctx.storage.load()));
    this.#trail = trailOf(chapterOf(this.save));
    this.settings = $state.raw(ctx.getSettings());
    this.#stopListening = ctx.onSettingsChange((settings) => {
      this.settings = settings;
      this.#world?.applySettings(this.#worldSettings());
    });
    this.#go('main-menu');
  }

  // The title

  setLanguage(language: Language): void {
    this.#ctx.updateSettings({ language });
  }

  setQuality(quality: QualitySetting): void {
    this.#commit({ ...this.save, settings: { ...this.save.settings, quality } });
    this.#world?.applySettings(this.#worldSettings());
  }

  /** Begin, or Continue. */
  begin(): void {
    this.moved = true;
    this.#commit(begin(this.save));
    this.#trail = { ...this.#trail, chapter: chapterOf(this.save) };
    if (this.world === 'lost') this.#renew();
    this.#go(this.world === 'ready' ? 'exploring' : 'loading-world');
  }

  toTitle(): void {
    this.#go('main-menu');
  }

  // The walk

  /** Uses what's at hand: with the key, or by its prompt. */
  use(thing: ThingId): void {
    if (!this.walking || this.watching) return;
    const used = use(this.#trail, thing);
    if (!used) return;
    const { trail, did } = used;
    this.#keep(trail);
    if (did.kind === 'found') {
      this.held = did.id;
      this.#go('interacting');
    }
    this.telling = told(did, this.t) ?? this.telling;
    this.#world?.set(shownOf(trail, this.held), did);
  }

  /** "Keep it": the card closes, and what the fragment opens can open. */
  keep(): void {
    if (this.flow.phase !== 'interacting') return;
    this.held = undefined;
    this.#go('exploring');
    this.#world?.set(shownOf(this.#trail));
  }

  /** Enough seen of the gate that opens. */
  skip(): void {
    this.#world?.skip();
  }

  /** The caption has been there long enough. */
  heard(): void {
    if (this.telling) {
      this.telling = undefined;
      return;
    }
    this.guiding = undefined;
    this.#world?.hush();
  }

  // The world

  /** The world goes on this canvas. Returns what to do when the canvas goes away. */
  attach(canvas: HTMLCanvasElement): () => void {
    let gone = false;
    void this.#open(canvas, () => gone);
    return () => {
      gone = true;
      this.#world?.destroy();
      this.#world = undefined;
    };
  }

  /** After the picture stopped: a new world on a new canvas. The walk goes on once it's drawn. */
  carryOn(): void {
    if (this.world === 'lost') this.#renew();
  }

  /** The graphics level that's drawn now. */
  get quality(): Exclude<QualitySetting, 'auto'> | undefined {
    return this.#world?.quality;
  }

  /** Escape, on a screen that has the focus itself. */
  requestPause(): void {
    this.#ctx.pause();
  }

  /** The touch stick: to the right and ahead, each from -1 to 1. */
  steer(right: number, ahead: number): void {
    this.#world?.steer(right, ahead);
  }

  // The play page

  pause(): void {
    this.#held = true;
    this.#world?.pause();
    this.flow = pause(this.flow);
    this.#persist();
  }

  resume(): void {
    this.#held = false;
    this.#world?.resume();
    this.#settle();
  }

  destroy(): void {
    this.#stopListening();
  }

  async #open(canvas: HTMLCanvasElement, gone: () => boolean): Promise<void> {
    try {
      const { NoWebGLError, createWorld } = await import('../world/world.ts');
      if (gone()) return;
      try {
        this.#world = createWorld({
          canvas,
          settings: this.#worldSettings(),
          place: this.#place ?? startOf(this.#trail),
          shown: shownOf(this.#trail, this.held),
          onReady: () => {
            this.world = 'ready';
            this.#settle();
          },
          onFailed: (error) => this.#fail(error),
          onLost: () => {
            this.#place = this.#world?.place;
            this.world = 'lost';
            if (inWorld(this.flow)) this.flow = pause(this.flow);
            this.#settle();
          },
          onPause: () => this.#ctx.pause(),
          onLearned: (lesson) => {
            this.learned = [...this.learned, lesson];
          },
          onArea: (area) => {
            this.arrival = { area, left: NAMED };
            this.#keep(arrive(this.#trail, area));
          },
          onNear: (thing) => {
            this.near = thing;
          },
          onUse: (thing) => this.use(thing),
          onCall: ({ line, speaks }) => {
            if (speaks) this.#listen(line);
          },
          onWatch: (gate) => {
            this.watching = gate;
            if (gate) this.telling = saying((t) => t.opened[gate], this.t);
          },
          onMark: (mark) => {
            this.mark = mark;
          },
        });
      } catch (error) {
        if (!(error instanceof NoWebGLError)) throw error;
        this.world = 'unsupported';
      }
      this.#show();
      if (this.#held) this.#world?.pause();
    } catch (error) {
      if (gone()) return;
      this.#fail(error);
      return;
    }
    this.#settle();
  }

  /** The Guide speaks. */
  #listen(line: LineId): void {
    this.guiding = saying((t) => t.guide[line], this.t);
    const trail = hear(this.#trail, line);
    this.#keep(trail);
    this.#world?.set(shownOf(trail));
  }

  /** The walk has gone on: saves what there is to save of it. */
  #keep(trail: Trail): void {
    const { chapter } = this.#trail;
    this.#trail = trail;
    if (trail.chapter !== chapter) this.#commit({ ...this.save, chapter: trail.chapter });
  }

  #fail(error: unknown): void {
    console.error('The world failed to load.', error);
    this.world = 'failed';
    this.#settle();
  }

  #renew(): void {
    // Whatever was on the way is gone with the old world.
    this.near = this.watching = undefined;
    this.mark = undefined;
    this.guiding = undefined;
    this.world = 'loading';
    this.canvas += 1;
  }

  /** The step that the world's state now calls for, unless the play page has the game paused. */
  #settle(): void {
    if (this.#held) return;
    // A walk whose picture was lost stays paused until there's a new one.
    if (this.stopped) return;
    this.flow = resume(this.flow);
    if (this.flow.phase === 'loading-world' && this.world !== 'loading') {
      this.#go(this.world === 'ready' ? 'exploring' : 'main-menu');
    }
  }

  #go(to: ActivePhase): void {
    this.flow = go(this.flow, to);
    this.#show();
  }

  /** The world follows what's on: the walk, a card over it, or the view behind the title. */
  #show(): void {
    const { flow } = this;
    const card = (flow.before ?? flow.phase) === 'interacting';
    const scene: WorldScene = !inWorld(flow) ? 'title' : card ? 'card' : 'walk';
    this.#world?.show(scene);
  }

  #worldSettings(): WorldSettings {
    const { quality, sensitivity, invertY, smoothCamera, master, ambience, effects } =
      this.save.settings;
    return {
      reducedMotion: this.settings.reducedMotion,
      sound: this.settings.sound,
      master,
      ambience,
      effects,
      quality,
      sensitivity,
      invertY,
      smoothCamera,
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

/** The walk that's saved, or the one that would begin now. */
const chapterOf = (save: SaveData) => begin(save).chapter!;

/** A caption that stays as long as it takes to read. */
const saying = (say: Caption['say'], t: Texts): Caption => ({ say, left: readingTime(say(t)) });

/** What there is to say about what the player did, if anything. */
function told(did: Did, t: Texts): Caption | undefined {
  if (did.kind === 'looked') return saying((texts_) => texts_.keepsakes[did.id], t);
  if (did.kind === 'waits') return saying((texts_) => texts_.closed[did.id], t);
  return undefined;
}
