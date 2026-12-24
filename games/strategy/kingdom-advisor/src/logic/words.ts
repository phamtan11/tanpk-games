/**
 * The game's Vietnamese words for the ids the rules use: seasons, measures, relations,
 * stability and threat levels. The rules keep their English ids, so saves and tests don't
 * depend on the wording.
 */
import type { Measure, SeasonName } from '../content/types.ts';
import {
  relationWord,
  stabilityWord,
  threatWord,
  type Relation,
  type StabilityWord,
  type THREAT_WORDS,
} from './kingdom.ts';
import { seasonName, yearOf } from './season.ts';

const SEASON_WORDS: Record<SeasonName, string> = {
  spring: 'xuân',
  summer: 'hè',
  autumn: 'thu',
  winter: 'đông',
};

/** "xuân" */
export const seasonWord = (season: number) => SEASON_WORDS[seasonName(season)];
/** "Mùa xuân, năm 1" */
export const seasonLabel = (season: number) => `Mùa ${seasonWord(season)}, năm ${yearOf(season)}`;

export const MEASURE_WORDS: Record<Measure, string> = {
  gold: 'vàng',
  food: 'lương thực',
  military: 'quân lực',
  happiness: 'lòng dân',
  stability: 'ổn định',
};

export const RELATION_LABELS: Record<Relation, string> = {
  Hostile: 'Thù địch',
  Wary: 'Dè chừng',
  Friendly: 'Thân thiện',
  Allied: 'Đồng minh',
};
/** "Dè chừng", for a relation from 0 to 100. */
export const relationLabel = (value: number) => RELATION_LABELS[relationWord(value)];

const STABILITY_LABELS: Record<StabilityWord, string> = {
  revolt: 'nổi loạn',
  unrest: 'bất ổn',
  uneasy: 'bất an',
  steady: 'vững',
};
export const stabilityLabel = (value: number) => STABILITY_LABELS[stabilityWord(value)];

const THREAT_LABELS: Record<(typeof THREAT_WORDS)[number], string> = {
  Gone: 'Hết',
  Quiet: 'Yên',
  Watchful: 'Cảnh giác',
  Raids: 'Quấy phá',
  Danger: 'Nguy cấp',
  War: 'Chiến tranh',
};
export const threatLabel = (level: number) => THREAT_LABELS[threatWord(level)];

const NUMBER_WORDS = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
  'mười',
  'mười một',
  'mười hai',
];
/** "ba", for counts up to twelve. */
export const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);
