/**
 * What the walk sounds like: the river, louder close to it and from where it is; the falls; the
 * same gusts of wind that bend the grass; birds; the Wanderer's own steps; the notes of what they
 * touch; and slow music over all of it. Nothing sounds before the player's first tap or key,
 * because browsers don't allow it, and nothing is ever said by sound alone.
 */
import { createMusic, dayOf, type Mood, type Phrase } from '../logic/music.ts';
import {
  SCALE,
  VARIATIONS,
  bowl,
  footstep,
  nearness,
  rushing,
  seamless,
  side,
  type Note,
  type Surface,
} from '../logic/sound.ts';
import birdsUrl from '../../assets/birds.m4a?url';
import riverUrl from '../../assets/river.m4a?url';

export interface SoundSettings {
  /** The player's Sound switch. */
  readonly sound: boolean;
  /** The volumes, 0 to 1. */
  readonly master: number;
  readonly music: number;
  readonly ambience: number;
  readonly effects: number;
}

/** What there is to hear from where the Wanderer stands. */
export interface Heard {
  /** Metres to the water's edge, and which way the water is. */
  readonly river: { readonly distance: number; readonly dx: number; readonly dz: number };
  /** The same for the nearest falling water, and how much of it there is, 0 to 1. */
  readonly falls: {
    readonly distance: number;
    readonly dx: number;
    readonly dz: number;
    readonly mighty: number;
  };
  /** How many birds there are here, 0 to 1. */
  readonly birds: number;
  /** The way the camera looks. */
  readonly yaw: number;
  /** How hard the wind blows here, 0 to 1. */
  readonly gust: number;
  /** What the music goes by, and whether there's any now. */
  readonly mood: Mood;
  readonly music: boolean;
}

export interface Audio {
  applySettings(settings: SoundSettings): void;
  /** Every frame. */
  update(heard: Heard): void;
  /** A foot comes down. `loud` is 0 to 1. */
  step(surface: Surface, loud: number): void;
  /** Something is touched, found or opened. */
  play(sound: Sound): void;
  pause(): void;
  resume(): void;
  dispose(): void;
  /** For the e2e tests: whether there's sound now, and which recordings have come. */
  state(): {
    readonly on: boolean;
    readonly layers: readonly string[];
    readonly steps: number;
    /** How many phrases of music have begun, and how loud each part is meant to be. */
    readonly phrases: number;
    readonly volumes: Readonly<Record<'master' | 'music' | 'ambience' | 'effects', number>>;
    readonly played: readonly Sound[];
  };
}

interface Ring {
  readonly note: Note;
  /** Seconds after the first one. */
  readonly after: number;
  readonly seconds: number;
  readonly loud: number;
  /** 0 is struck, 1 is only breathed. */
  readonly soft: number;
}

const struck = (note: Note, after = 0, loud = 0.4, seconds = 3.2): Ring => ({
  note,
  after,
  seconds,
  loud,
  soft: 0.1,
});
const breathed = (note: Note, after = 0, loud = 0.3, seconds = 5): Ring => ({
  note,
  after,
  seconds,
  loud,
  soft: 1,
});

/** Everything that rings, by what it's for. */
const SOUNDS = {
  found: [
    breathed('d4', 0, 0.26),
    struck('a4', 0.02, 0.26),
    struck('d5', 0.16, 0.28),
    struck('fis5', 0.34, 0.24),
    struck('a5', 0.6, 0.14),
  ],
  gate: [
    breathed('d3', 0, 0.4, 7),
    breathed('a3', 0.5, 0.32, 6.5),
    breathed('d4', 1.1, 0.26, 6),
    breathed('fis4', 1.8, 0.22, 5.5),
  ],
  sit: [breathed('d3', 0, 0.3, 5), breathed('a3', 0.5, 0.2, 5)],
  release: [struck('a4', 0, 0.2, 4), struck('d5', 0.3, 0.16, 4), breathed('d4', 0.2, 0.16, 6)],
  ripple: [struck('a4')],
  leaf: [struck('d5')],
  wave: [struck('fis5', 0, 0.34)],
  wrong: [breathed('d3', 0, 0.5, 2.6), breathed('e4', 0.03, 0.1, 1.6)],
  stones: [struck('a4', 0, 0.3, 4), struck('d5', 0.08, 0.3, 4), struck('fis5', 0.16, 0.26, 4)],
  turn1: [struck('d5', 0, 0.2, 1.6), breathed('d4', 0, 0.16, 2.4)],
  turn2: [struck('fis5', 0, 0.2, 1.6), breathed('fis4', 0, 0.16, 2.4)],
  turn3: [struck('a5', 0, 0.18, 1.6), breathed('a4', 0, 0.16, 2.4)],
  light: [
    struck('d5', 0, 0.24, 4),
    struck('fis5', 0.14, 0.24, 4),
    struck('a5', 0.28, 0.22, 4),
    struck('d6', 0.46, 0.16, 4),
  ],
} as const satisfies Record<string, readonly Ring[]>;
export type Sound = keyof typeof SOUNDS;

const RECORDINGS = { river: riverUrl, birds: birdsUrl } as const;
type Recording = keyof typeof RECORDINGS;
/** How long the end of a recording runs on over its beginning, in seconds. */
const BLEND = 3;
/** How long the noise is that the wind is made of. */
const AIR = 9;
/** How quickly a layer follows the walk, and how quickly everything comes and goes. */
const EASE = 0.7;
const FADE = 0.05;
/** How long the valley answers the music, in seconds. */
const ECHO = 3.4;
/** The first phrase waits this long, and every one is made ready this long before it's due. */
const FIRST = 4;
const AHEAD = 0.6;
/** What a browser takes for a sign of the player. */
const SIGNS = ['pointerup', 'touchend', 'click', 'keydown'] as const;

interface Graph {
  readonly context: AudioContext;
  readonly master: GainNode;
  readonly ambience: GainNode;
  readonly effects: GainNode;
  readonly music: GainNode;
  /** Where the music is played into. */
  readonly band: Band;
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

/** Falling water: the same moving air, lower and without gusts. */
function pour(context: AudioContext, to: AudioNode) {
  const [left, right] = rushing(AIR - 2, context.sampleRate);
  const buffer = context.createBuffer(2, left.length, context.sampleRate);
  buffer.getChannelData(0).set(left);
  buffer.getChannelData(1).set(right);
  const source = new AudioBufferSourceNode(context, { buffer, loop: true, playbackRate: 0.83 });
  const gain = new GainNode(context, { gain: 0 });
  const pan = new StereoPannerNode(context);
  // A body that rumbles, and spray on top of it.
  const body = new BiquadFilterNode(context, { type: 'lowpass', frequency: 420, Q: 0.3 });
  const spray = new BiquadFilterNode(context, { type: 'bandpass', frequency: 1500, Q: 0.35 });
  const thin = new GainNode(context, { gain: 0.32 });
  source.connect(body).connect(gain);
  source.connect(spray).connect(thin).connect(gain);
  gain.connect(pan).connect(to);
  source.start();
  return { gain: gain.gain, pan: pan.pan };
}

/** What the music goes through: a soft filter, and a wide valley that answers. */
interface Band {
  readonly pads: AudioNode;
  readonly bowls: AudioNode;
  /** Fades it out while something else has the ear. */
  readonly level: AudioParam;
}

function band(context: AudioContext, to: AudioNode): Band {
  const level = new GainNode(context, { gain: 0 });
  level.connect(to);
  const [left, right] = rushing(ECHO, context.sampleRate);
  const answer = context.createBuffer(2, left.length, context.sampleRate);
  [left, right].forEach((ear, channel) => {
    // It comes back a little later, and dies away.
    const late = 0.02 * context.sampleRate;
    const samples = ear.map((value, i) =>
      i < late ? 0 : value * Math.exp((-6.2 * (i - late)) / ear.length),
    );
    answer.getChannelData(channel).set(samples);
  });
  const echo = new ConvolverNode(context, { buffer: answer });
  const far = new GainNode(context, { gain: 0.5 });
  const dull = new BiquadFilterNode(context, { type: 'lowpass', frequency: 1800, Q: 0.2 });
  echo.connect(dull).connect(far).connect(level);
  const pads = new BiquadFilterNode(context, { type: 'lowpass', frequency: 760, Q: 0.3 });
  pads.connect(level);
  pads.connect(echo);
  const bowls = new GainNode(context, { gain: 0.6 });
  bowls.connect(level);
  bowls.connect(echo);
  return { pads, bowls, level: level.gain };
}

/** Plays one phrase, from `start` on. */
function perform(context: AudioContext, { pads, bowls }: Band, { tones }: Phrase, start: number) {
  for (const { note, at, seconds, loud, pad } of tones) {
    const from = start + at;
    const until = from + seconds;
    if (pad) {
      const gain = new GainNode(context, { gain: 0 });
      gain.connect(pads);
      gain.gain.setValueAtTime(0, from);
      gain.gain.linearRampToValueAtTime(loud, from + 0.42 * seconds);
      gain.gain.linearRampToValueAtTime(0.7 * loud, from + 0.6 * seconds);
      gain.gain.linearRampToValueAtTime(0, until);
      // Two that are almost the same drift against each other, so it never stands still.
      for (const [by, type, part] of [
        [0.9985, 'triangle', 0.42],
        [1.0015, 'triangle', 0.42],
        [2.001, 'sine', 0.1],
      ] as const) {
        const tone = new OscillatorNode(context, { type, frequency: SCALE[note] * by });
        tone.connect(new GainNode(context, { gain: part })).connect(gain);
        tone.start(from);
        tone.stop(until + 0.05);
      }
      continue;
    }
    for (const { by, loud: part, ring } of bowl(0.7)) {
      const tone = new OscillatorNode(context, { frequency: SCALE[note] * by });
      const gain = new GainNode(context, { gain: 0 });
      gain.gain.setValueAtTime(0, from);
      gain.gain.linearRampToValueAtTime(loud * part, from + 0.09);
      gain.gain.setTargetAtTime(0, from + 0.09, (seconds * ring) / 4.6);
      tone.connect(gain).connect(bowls);
      tone.start(from);
      tone.stop(from + 0.09 + 1.5 * seconds * ring);
    }
  }
}

export function createAudio(settings: SoundSettings): Audio {
  let current = settings;
  let graph: Graph | undefined;
  let paused = false;
  let over = false;
  const layers = new Map<Recording, { readonly gain: GainNode; readonly pan: StereoPannerNode }>();
  let wind: Wind | undefined;
  let falling: ReturnType<typeof pour> | undefined;
  const played: Sound[] = [];
  const treads = new Map<Surface, AudioBuffer[]>();
  let last = 0;
  let steps = 0;
  const music = createMusic(dayOf(new Date()));
  /** When the next phrase is due, by the context's own clock: it stands still in a pause. */
  let due: number | undefined;
  let phrases = 0;
  let before: Mood | undefined;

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
    const tune = new GainNode(context, { gain: current.music });
    ambience.connect(master);
    effects.connect(master);
    tune.connect(master);
    master.connect(context.destination);
    return { context, master, ambience, effects, music: tune, band: band(context, tune) };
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
      falling = pour(graph.context, graph.ambience);
      for (const name of Object.keys(RECORDINGS) as Recording[]) void add(graph, name);
    }
    if (!graph) return;
    const { context, master, ambience, effects, music: tune } = graph;
    const now = context.currentTime;
    ambience.gain.setTargetAtTime(current.ambience, now, FADE);
    effects.gain.setTargetAtTime(current.effects, now, FADE);
    tune.gain.setTargetAtTime(current.music, now, FADE);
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
    update({ river, falls, birds, yaw, gust, mood, music: plays }) {
      if (!graph) return;
      const now = graph.context.currentTime;
      graph.band.level.setTargetAtTime(plays ? 1 : 0, now, 2 * EASE);
      due ??= now + FIRST;
      // The end of the walk has a tune, and doesn't wait for the last chord to be over.
      if (mood === 'ending' && before !== 'ending') due = Math.min(due, now + FIRST);
      before = mood;
      if (graph.context.state === 'running' && now > due - AHEAD) {
        const phrase = music.next(mood);
        const start = Math.max(due, now + 0.05);
        // Turned down to nothing, or not wanted now, it costs nothing either.
        if (plays && current.music > 0) perform(graph.context, graph.band, phrase, start);
        due = start + phrase.seconds;
        phrases += 1;
      }
      const near = nearness(river.distance, 10);
      layers.get('river')?.gain.gain.setTargetAtTime(0.12 + 0.88 * near, now, EASE);
      const where = 0.7 * side(river.dx, river.dz, yaw, 5);
      layers.get('river')?.pan.pan.setTargetAtTime(where, now, 0.15);
      layers.get('birds')?.gain.gain.setTargetAtTime(0.6 * birds, now, 2 * EASE);
      const loud = falls.mighty * nearness(falls.distance, 14);
      falling?.gain.setTargetAtTime(0.62 * loud, now, EASE);
      falling?.pan.setTargetAtTime(0.6 * side(falls.dx, falls.dz, yaw, 8), now, 0.15);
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
    play(sound) {
      if (__TANPK_E2E__) played.push(sound);
      if (!graph || graph.context.state !== 'running') return;
      const { context, effects } = graph;
      for (const { note, after, seconds, loud, soft } of SOUNDS[sound]) {
        const start = context.currentTime + after;
        const come = 0.006 + 0.3 * soft;
        for (const { by, loud: part, ring: long } of bowl(soft)) {
          const tone = new OscillatorNode(context, { frequency: SCALE[note] * by });
          const gain = new GainNode(context, { gain: 0 });
          gain.gain.setValueAtTime(0, start);
          gain.gain.linearRampToValueAtTime(loud * part, start + come);
          gain.gain.setTargetAtTime(0, start + come, (seconds * long) / 4.6);
          tone.connect(gain).connect(effects);
          tone.start(start);
          // By then there's a thousandth of it left.
          tone.stop(start + come + 1.5 * seconds * long);
        }
      }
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
      phrases,
      volumes: {
        master: current.master,
        music: current.music,
        ambience: current.ambience,
        effects: current.effects,
      },
      played,
    }),
  };
}
