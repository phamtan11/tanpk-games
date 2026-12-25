/**
 * The graphics levels (docs/inner-journey/technical-spec.md, "Graphics quality"). So far a level
 * only caps the pixel ratio: shadows, grass and particles join it with the shore.
 */
import type { QualitySetting } from '../logic/save.ts';

export type Quality = Exclude<QualitySetting, 'auto'>;

/** Drawing more pixels than this per CSS pixel costs a lot and shows little. */
export const PIXEL_RATIO: Readonly<Record<Quality, number>> = { low: 1, medium: 1.5, high: 2 };

/** Auto starts at Medium, or at Low on a phone. */
export const resolveQuality = (setting: QualitySetting, phone: boolean): Quality =>
  setting === 'auto' ? (phone ? 'low' : 'medium') : setting;

/** A small screen that's touched: where heat and battery matter most. */
export const isPhone = (): boolean =>
  matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
