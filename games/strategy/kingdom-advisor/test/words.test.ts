import { describe, expect, it } from 'vitest';
import {
  numberWord,
  relationLabel,
  seasonLabel,
  stabilityLabel,
  threatLabel,
} from '../src/logic/words.ts';

describe('the words for the ids the rules use', () => {
  it('names seasons and counts them', () => {
    expect([0, 1, 2, 3].map((s) => seasonLabel(s))).toEqual([
      'Mùa xuân, năm 1',
      'Mùa hè, năm 1',
      'Mùa thu, năm 1',
      'Mùa đông, năm 1',
    ]);
    expect(numberWord(3)).toBe('ba');
    expect(numberWord(12)).toBe('mười hai');
    expect(numberWord(13)).toBe('13');
  });

  it('names how things stand, from the numbers', () => {
    expect([0, 30, 60, 90].map((v) => relationLabel(v))).toEqual([
      'Thù địch',
      'Dè chừng',
      'Thân thiện',
      'Đồng minh',
    ]);
    expect([0, 20, 50, 80].map((v) => stabilityLabel(v))).toEqual([
      'nổi loạn',
      'bất ổn',
      'bất an',
      'vững',
    ]);
    expect([0, 1, 2, 3, 4, 5].map((v) => threatLabel(v))).toEqual([
      'Hết',
      'Yên',
      'Cảnh giác',
      'Quấy phá',
      'Nguy cấp',
      'Chiến tranh',
    ]);
  });
});
