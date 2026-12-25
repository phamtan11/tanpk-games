import { describe, expect, it } from 'vitest';
import { LANGUAGE_NAMES, texts } from '../src/content/index.ts';
import manifest from '../src/manifest.ts';

const en = texts('en');
const vi = texts('vi');

/** Every text, by its path: "lost.title". */
function flatten(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, item]) =>
    flatten(item, path ? `${path}.${key}` : key),
  );
}

describe('the texts', () => {
  const english = new Map(flatten(en));
  const vietnamese = new Map(flatten(vi));

  it('are all there in both languages', () => {
    expect([...vietnamese.keys()]).toEqual([...english.keys()]);
    for (const [path, text] of [...english, ...vietnamese]) expect(text.trim(), path).toBe(text);
    for (const [path, text] of [...english, ...vietnamese]) expect(text, path).not.toBe('');
  });

  it('are Vietnamese in Vietnamese', () => {
    // The game's name is the same in both, and so is a word that Vietnamese has taken in.
    const same = [...vietnamese].filter(([path, text]) => english.get(path) === text);
    expect(same.map(([path]) => path)).toEqual(['title', 'menu']);
    // Composed letters (NFC), so every font finds its accents.
    for (const [path, text] of vietnamese) expect(text.normalize('NFC'), path).toBe(text);
  });

  it('say the same thing as the portal does', () => {
    expect(en.title).toBe(manifest.title);
    expect(en.pitch).toBe(manifest.pitch);
    expect(vi.pitch).toBe(manifest.translations?.vi.pitch);
  });

  // "Nothing in either language promises a benefit or judges the player" (implementation-plan.md).
  it('promise nothing, and judge nobody', () => {
    const says = (words: readonly string[]) =>
      new RegExp(`(?<!\\p{L})(?:${words.join('|')})(?!\\p{L})`, 'iu');
    const promises = {
      en: says([
        ...['heal(s|ing)?', 'cure[sd]?', 'therap(y|ies|eutic)', 'treatment', 'clinical(ly)?'],
        ...['anxiety', 'depress(ion|ed)', 'stress', 'insomnia', 'health(y|ier)?', 'benefits?'],
        ...['reliev(e|es|ed|ing)', 'reduc(e|es|ed|ing)', 'improv(e|es|ed|ing)', 'calm(er|s)? you'],
        ...['relax(es|ed|ing)?', "you('ll| will) (feel|be|sleep)", 'better', 'proven'],
      ]),
      vi: says([
        ...['chữa( lành| trị)?', 'trị liệu', 'điều trị', 'lâm sàng', 'sức khoẻ', 'sức khỏe'],
        ...['lo âu', 'trầm cảm', 'căng thẳng', 'mất ngủ', 'lợi ích', 'giảm', 'cải thiện'],
        ...['thư giãn', 'tốt hơn', 'dễ chịu hơn', 'bạn sẽ', 'giúp bạn', 'chứng minh'],
      ]),
    };
    const judgements = {
      en: says([
        ...['well done', 'good job', 'great', 'perfect(ly)?', 'excellent', 'congratulations'],
        ...['success(ful|fully)?', 'fail(s|ed|ure)?', 'wrong', 'should', 'must', 'streaks?'],
        ...[
          'scores?',
          'points?',
          'goals?',
          'progress so far',
          'completed?',
          'only managed',
          'try harder',
        ],
      ]),
      vi: says([
        ...['giỏi', 'tuyệt vời', 'hoàn hảo', 'xuất sắc', 'chúc mừng', 'làm tốt', 'thành công'],
        ...['thất bại', 'sai', 'nên', 'phải', 'chuỗi ngày', 'điểm số', 'mục tiêu', 'hoàn thành'],
        ...['cố gắng', 'cố lên'],
      ]),
    };
    const meditation =
      /^(breathe|sitting|breathing|leaf|reflection|ending|journal|shelf|prompts\.seats)(\.|$)/;
    for (const [language, all] of [['en', english] as const, ['vi', vietnamese] as const]) {
      const about = [...all].filter(([path]) => meditation.test(path));
      expect(about.length).toBeGreaterThan(25);
      for (const [path, text] of about) {
        // A question can't promise anything.
        if (!text.endsWith('?')) {
          expect(text, `${language} ${path}`).not.toMatch(promises[language]);
        }
        expect(text, `${language} ${path}`).not.toMatch(judgements[language]);
        expect(text, `${language} ${path}`).not.toContain('!');
      }
    }
    // The lists do find such words, with and without accents around them.
    expect('This will reduce stress.').toMatch(promises.en);
    expect('Bạn sẽ thấy dễ chịu hơn.').toMatch(promises.vi);
    expect('Bạn đã làm tốt lắm').toMatch(judgements.vi);
  });

  it('name each language in that language', () => {
    expect(LANGUAGE_NAMES.map(({ name }) => name)).toEqual(['English', 'Tiếng Việt']);
  });
});
