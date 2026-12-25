/**
 * What the walk sounds like: the river, louder close to it and from where it is; the same gusts of
 * wind that bend the grass; birds; and the Wanderer's own steps. Nothing sounds before the player's first tap or
 * key, because browsers don't allow it, and nothing is ever said by sound alone.
 */
import {
  VARIATIONS,
  footstep,
  nearness,
  rushing,
  seamless,
  side,
  type Surface,
} from '../logic/sound.ts';
import birdsUrl from '../../assets/birds.m4a?url';
import riverUrl from '../../assets/river.m4a?url';

export interface SoundSettings {
  /** The player's Sound switch. */
  readonly sound: boolean;
  /** The volumes, 0 to 1. */
  readonly master: number;
  readonly ambience: number;
  readonly effects: number;
}

/** What there is to hear from where the Wanderer stands. */
export interface Heard {
  /** Metres to the water's edge, and which way the water is. */
  readonly river: { readonly distance: number; readonly dx: number; readonly dz: number };
  /** The way the camera looks. */
  readonly yaw: number;
  /** How hard the wind blows here, 0 to 1. */
  readonly gust: number;
}

export interface Audio {
  applySettings(settings: SoundSettings): void;
  /** Every frame. */
  update(heard: Heard): void;
  /** A foot comes down. `loud` is 0 to 1. */
  step(surface: Surface, loud: number): void;
  pause(): void;
  resume(): void;
  dispose(): void;
  /** For the e2e tests: whether there's sound now, and which recordings have come. */
  state(): { readonly on: boolean; readonly layers: readonly string[]; readonly steps: number };
}

const RECORDINGS = { river: riverUrl, birds: birdsUrl } as const;
type Recording = keyof typeof RECORDINGS;
/** How long the end of a recording runs on over its beginning, in seconds. */
const BLEND = 3;
/** How long the noise is that the wind is made of. */
const AIR = 9;
/** How quickly a layer follows the walk, and how quickly everything comes and goes. */
const EASE = 0.7;
const FADE = 0.05;
/** What a browser takes for a sign of the player. */
const SIGNS = ['pointerup', 'touchend', 'click', 'keydown'] as const;

interface Graph {
  readonly context: AudioContext;
  readonly master: GainNode;
  readonly ambience: GainNode;
  readonly effects: GainNode;
}

/** Moving air, and the leaves and the grass it goes through. */
interface Wind {
  readonly air: GainNode;
  readonly pitch: AudioParam;
  readonly leaves: GainNode;
}

function blow(context: AudioContext, to: AudioNode): Wind {
  const [left, right] = rushing(AIR, context.sampleRate);
  const buffer = context.createBuffer(2, left.length, context.sampleRate);
  buffer.getChannelData(0).set(left);
  buffer.getChannelData(1).set(right);
  const source = new AudioBufferSourceNode(context, { buffer, loop: true });
  const low = new BiquadFilterNode(context, { type: 'bandpass', frequency: 320, Q: 0.55 });
  const air = new GainNode(context, { gain: 0 });
  source.connect(low).connect(air).connect(to);
  const high = new BiquadFilterNode(context, { type: 'highpass', frequency: 2200, Q: 0.4 });
  const soft = new BiquadFilterNode(context, { type: 'lowpass', frequency: 5200, Q: 0.4 });
  const leaves = new GainNode(context, { gain: 0 });
  source.connect(high).connect(soft).connect(leaves).connect(to);
  source.start();
  return { air, pitch: low.frequency, leaves };
}

export function createAudio(settings: SoundSettings): Audio {
  let current = settings;
  let graph: Graph | undefined;
  let paused = false;
  let over = false;
  const layers = new Map<Recording, { readonly gain: GainNode; readonly pan: StereoPannerNode }>();
  let wind: Wind | undefined;
  const treads = new Map<Surface, AudioBuffer[]>();
  let last = 0;
  let steps = 0;

  /** A layer comes in once its file is there. Without it, the walk is only quieter. */
  const add = async ({ context, ambience }: Graph, name: Recording) => {
    try {
      const response = await fetch(RECORDINGS[name]);
      if (!response.ok) return;
      const recording = await context.decodeAudioData(await response.arrayBuffer());
      if (over) return;
      const rounds = Array.from({ length: recording.numberOfChannels }, (_, channel) =>
        seamless(recording.getChannelData(channel), BLEND * recording.sampleRate),
      );
      const length = rounds[0]?.length ?? 0;
      if (length === 0) return;
      const loop = context.createBuffer(rounds.length, length, recording.sampleRate);
      rounds.forEach((samples, channel) => loop.getChannelData(channel).set(samples));
      const source = new AudioBufferSourceNode(context, { buffer: loop, loop: true });
      const gain = new GainNode(context, { gain: 0 });
      const pan = new StereoPannerNode(context);
      source.connect(gain).connect(pan).connect(ambience);
      source.start(0, Math.random() * loop.duration);
      layers.set(name, { gain, pan });
    } catch {
      // This browser can't read the file, or the player is offline.
    }
  };

  const open = (): Graph => {
    const context = new AudioContext();
    const master = new GainNode(context, { gain: 0 });
    const ambience = new GainNode(context, { gain: current.ambience });
    const effects = new GainNode(context, { gain: current.effects });
    ambience.connect(master);
    effects.connect(master);
    master.connect(context.destination);
    return { context, master, ambience, effects };
  };

  /**
   * Sound or silence, by what the player wants now. It starts only while the browser sees the
   * player do something, and it fades before it stops, so it never clicks.
   */
  const settle = () => {
    const wanted = current.sound && !paused && !over;
    if (wanted && !graph && typeof AudioContext !== 'undefined') {
      graph = open();
      wind = blow(graph.context, graph.ambience);
      for (const name of Object.keys(RECORDINGS) as Recording[]) void add(graph, name);
    }
    if (!graph) return;
    const { context, master, ambience, effects } = graph;
    const now = context.currentTime;
    ambience.gain.setTargetAtTime(current.ambience, now, FADE);
    effects.gain.setTargetAtTime(current.effects, now, FADE);
    master.gain.setTargetAtTime(wanted ? current.master : 0, now, FADE);
    if (wanted) {
      if (context.state !== 'running') void context.resume().catch(() => undefined);
      return;
    }
    setTimeout(() => {
      if (paused || !current.sound) void context.suspend().catch(() => undefined);
    }, FADE * 5000);
  };

  /** The player is there. */
  const wake = () => {
    if (current.sound && !paused && graph?.context.state !== 'running') settle();
  };
  for (const sign of SIGNS) addEventListener(sign, wake, { capture: true, passive: true });
  // They were already: this world comes after another, or its files took their time.
  if (navigator.userActivation?.hasBeenActive) settle();

  return {
    applySettings(next) {
      const was = current;
      current = next;
      // Switched on: the player has just pressed something. Otherwise only what's on changes.
      if (graph || (next.sound && !was.sound)) settle();
    },
    update({ river, yaw, gust }) {
      if (!graph) return;
      const now = graph.context.currentTime;
      const near = nearness(river.distance, 10);
      layers.get('river')?.gain.gain.setTargetAtTime(0.12 + 0.88 * near, now, EASE);
      const where = 0.7 * side(river.dx, river.dz, yaw, 5);
      layers.get('river')?.pan.pan.setTargetAtTime(where, now, 0.15);
      layers.get('birds')?.gain.gain.setTargetAtTime(0.6, now, EASE);
      if (!wind) return;
      wind.air.gain.setTargetAtTime(0.1 + 0.34 * gust, now, EASE);
      wind.pitch.setTargetAtTime(280 + 260 * gust, now, EASE);
      wind.leaves.gain.setTargetAtTime(0.012 + 0.07 * gust * gust, now, EASE);
    },
    step(surface, loud) {
      if (!graph || graph.context.state !== 'running') return;
      const { context, effects } = graph;
      let sounds = treads.get(surface);
      if (!sounds) {
        sounds = Array.from({ length: VARIATIONS }, (_, i) => {
          const samples = footstep(surface, i, context.sampleRate);
          const buffer = context.createBuffer(1, samples.length, context.sampleRate);
          buffer.getChannelData(0).set(samples);
          return buffer;
        });
        treads.set(surface, sounds);
      }
      // Never the same one twice in a row.
      last = (last + 1 + Math.floor(Math.random() * (VARIATIONS - 1))) % VARIATIONS;
      const source = new AudioBufferSourceNode(context, {
        buffer: sounds[last] ?? null,
        playbackRate: 0.92 + 0.16 * Math.random(),
      });
      source.connect(new GainNode(context, { gain: loud })).connect(effects);
      source.start();
      steps += 1;
    },
    pause() {
      paused = true;
      settle();
    },
    resume() {
      paused = false;
      if (graph || navigator.userActivation?.hasBeenActive) settle();
    },
    dispose() {
      over = true;
      for (const sign of SIGNS) removeEventListener(sign, wake, { capture: true });
      void graph?.context.close().catch(() => undefined);
    },
    state: () => ({
      on: graph?.context.state === 'running' && current.sound && !paused,
      layers: [...layers.keys()],
      steps,
    }),
  };
}
