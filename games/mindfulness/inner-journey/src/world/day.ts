/**
 * The light of the day. It follows the walk: early morning at the shore, a clear morning on the
 * path, a golden afternoon by the river, and dusk at the falls. Only colours change. The sun
 * stays where it is, so shadows and the light in the leaves never jump
 * (docs/inner-journey/game-design.md, "The world").
 */
import { Color, Vector3, type IUniform } from 'three';
import type { AreaId } from '../content/ids.ts';
import { smoothstep } from '../logic/noise.ts';
import { ink } from './palette.ts';

/** What the hour decides, by the names the shaders know it by. */
export interface Hour {
  readonly uSunLight: Color;
  readonly uSkyLight: Color;
  readonly uGroundLight: Color;
  /** The colour of far away, and the same towards the sun. */
  readonly uMist: Color;
  readonly uMistSun: Color;
  /** How dense the mist is, how fast it thins with height, and the height it's measured from. */
  readonly uMistShape: Vector3;
  /** The sky from the top down, and what the water shows of it. */
  readonly uZenith: Color;
  readonly uMiddle: Color;
  readonly uSkyHigh: Color;
  /** Clouds in the sky, and the ones between the islands: their light and their shade. */
  readonly uCloud: Color;
  readonly uCloudShade: Color;
  readonly uPuff: Color;
  readonly uPuffShade: Color;
  /** 0 by day. At 1, the dust in the air has turned into fireflies. */
  readonly uDusk: number;
}

const light = (hex: string, strength: number) => new Color(hex).multiplyScalar(strength);
/** From one colour of the palette to another, and then a part of the way to a third. */
const blend = (
  [from, to, part]: Parameters<typeof ink>,
  [last, rest]: readonly [Parameters<typeof ink>[0], number],
) => ink(from, to, part).lerp(ink(last), rest);

const HOURS: Readonly<Record<AreaId, Hour>> = {
  shore: {
    uSunLight: light('#ffcf8a', 2.35),
    uSkyLight: light('#8fc0c4', 0.95),
    uGroundLight: light('#7a7f5c', 0.5),
    uMist: ink('river', 'mist', 0.68),
    uMistSun: ink('gold', 'mist', 0.5),
    uMistShape: new Vector3(0.0062, 0.085, 1),
    uZenith: ink('river', 'teal', 0.3),
    uMiddle: ink('river', 'mist', 0.42),
    uSkyHigh: ink('river', 'mist', 0.42),
    uCloud: ink('mist', 'gold', 0.08),
    uCloudShade: blend(['river', 'lavender', 0.24], ['mist', 0.42]),
    uPuff: ink('mist', 'gold', 0.12),
    uPuffShade: ink('river', 'mist', 0.62),
    uDusk: 0,
  },
  path: {
    uSunLight: light('#ffdca4', 2.5),
    uSkyLight: light('#92c3d0', 1),
    uGroundLight: light('#7d8a5c', 0.55),
    uMist: ink('river', 'mist', 0.74),
    uMistSun: ink('gold', 'mist', 0.66),
    uMistShape: new Vector3(0.0056, 0.085, 4),
    uZenith: ink('river', 'teal', 0.2),
    uMiddle: ink('river', 'mist', 0.36),
    uSkyHigh: ink('river', 'mist', 0.46),
    uCloud: ink('mist', 'gold', 0.03),
    uCloudShade: ink('river', 'mist', 0.55),
    uPuff: ink('mist', 'gold', 0.06),
    uPuffShade: ink('river', 'mist', 0.68),
    uDusk: 0,
  },
  river: {
    uSunLight: light('#ffbe68', 2.55),
    uSkyLight: light('#9fbcae', 0.92),
    uGroundLight: light('#8a7f56', 0.55),
    uMist: blend(['river', 'mist', 0.6], ['gold', 0.3]),
    uMistSun: ink('gold', 'mist', 0.24),
    uMistShape: new Vector3(0.0066, 0.085, 8),
    uZenith: blend(['river', 'teal', 0.22], ['mist', 0.08]),
    uMiddle: blend(['river', 'mist', 0.5], ['gold', 0.3]),
    uSkyHigh: blend(['river', 'mist', 0.45], ['gold', 0.22]),
    uCloud: ink('mist', 'gold', 0.34),
    uCloudShade: blend(['river', 'lavender', 0.4], ['mist', 0.4]),
    uPuff: ink('mist', 'gold', 0.34),
    uPuffShade: blend(['river', 'mist', 0.6], ['gold', 0.16]),
    uDusk: 0,
  },
  falls: {
    uSunLight: light('#ffa884', 1.75),
    uSkyLight: light('#a49bd2', 0.92),
    uGroundLight: light('#6c6684', 0.5),
    uMist: blend(['lavender', 'mist', 0.42], ['river', 0.2]),
    uMistSun: blend(['blossom', 'gold', 0.5], ['mist', 0.22]),
    uMistShape: new Vector3(0.0074, 0.085, 13),
    uZenith: ink('teal', 'lavender', 0.42),
    uMiddle: blend(['lavender', 'river', 0.3], ['mist', 0.24]),
    uSkyHigh: blend(['lavender', 'river', 0.25], ['mist', 0.3]),
    uCloud: blend(['blossom', 'gold', 0.4], ['mist', 0.42]),
    uCloudShade: blend(['lavender', 'teal', 0.3], ['mist', 0.2]),
    uPuff: blend(['blossom', 'gold', 0.35], ['mist', 0.6]),
    uPuffShade: blend(['lavender', 'river', 0.25], ['mist', 0.36]),
    uDusk: 1,
  },
};

/** The ways between the areas, from south to north: over each, one hour turns into the next. */
const TURNS: readonly (readonly [to: AreaId, from: number, until: number])[] = [
  ['path', -14, -36],
  ['river', -56, -80],
  ['falls', -102, -119],
];

type HourUniforms = { readonly [K in keyof Hour]: IUniform<Hour[K]> };

export interface Day {
  readonly uniforms: HourUniforms;
  /** Turns to the light of a place this far north. */
  turn(z: number): void;
}

export function createDay(): Day {
  const keys = Object.keys(HOURS.shore) as (keyof Hour)[];
  const uniforms = Object.fromEntries(
    keys.map((key) => {
      const value = HOURS.shore[key];
      return [key, { value: typeof value === 'number' ? value : value.clone() }];
    }),
  ) as unknown as HourUniforms;
  let last = Infinity;
  return {
    uniforms,
    turn(z) {
      if (Math.abs(z - last) < 0.02) return;
      last = z;
      for (const key of keys) {
        const uniform = uniforms[key] as IUniform<unknown>;
        const from = HOURS.shore[key];
        if (typeof from === 'number') uniform.value = from;
        else (uniform.value as Color).copy(from as Color);
      }
      for (const [area, from, until] of TURNS) {
        const part = smoothstep(from, until, z);
        if (part === 0) continue;
        for (const key of keys) {
          const uniform = uniforms[key] as IUniform<unknown>;
          const to = HOURS[area][key];
          if (typeof to === 'number')
            uniform.value = (uniform.value as number) * (1 - part) + to * part;
          else (uniform.value as Color).lerp(to as Color, part);
        }
      }
    },
  };
}
