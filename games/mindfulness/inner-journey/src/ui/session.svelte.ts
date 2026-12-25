/**
 * The game's state and actions, shared by its screens. The rules are in src/logic: this class
 * calls them, saves, and tells the 3D world what to show. It is the only one that talks to both
 * sides: the screens don't know the world, and the world doesn't know the screens.
 */
import type { GameContext, Language, PlayerSettings } from '@tanpk-games/platform';
import { texts } from '../content/index.ts';
import { START, go, inWorld, pause, resume, type ActivePhase, type Flow } from '../logic/flow.ts';
import { begin, parseSave, type QualitySetting, type SaveData } from '../logic/save.ts';
import type { Lesson, Place, World, WorldSettings } from '../world/world.ts';

/**
 * - `loading`: its code is on its way, or its first frame is
 * - `lost`: the browser took its graphics memory; it can be made again
 * - `failed`: its code didn't arrive; the page has to be loaded again
 * - `unsupported`: this browser has no WebGL 2
 */
export type WorldState = 'loading' | 'ready' | 'lost' | 'failed' | 'unsupported';

/** What the first minute teaches, in this order. */
const LESSONS: readonly Lesson[] = ['look', 'walk'];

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
  readonly hint = $derived.by(() => LESSONS.find((one) => !this.learned.includes(one)));

  readonly #ctx: GameContext;
  readonly #stopListening: () => void;
  #world: World | undefined;
  /** Where the Wanderer was when the picture was lost. */
  #place: Place | undefined;
  /** The play page has paused the game. */
  #held = false;

  constructor(ctx: GameContext) {
    this.#ctx = ctx;
    this.save = $state.raw(parseSave(ctx.storage.load()));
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
    if (this.world === 'lost') this.#renew();
    this.#go(this.world === 'ready' ? 'exploring' : 'loading-world');
  }

  toTitle(): void {
    this.#go('main-menu');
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
          place: this.#place,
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

  #fail(error: unknown): void {
    console.error('The world failed to load.', error);
    this.world = 'failed';
    this.#settle();
  }

  #renew(): void {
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

  /** The world follows what's on: the walk, or the view behind the title. */
  #show(): void {
    this.#world?.show(inWorld(this.flow) ? 'walk' : 'title');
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
