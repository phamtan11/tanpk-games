import { describe, expect, it } from 'vitest';
import { meetings } from '../src/content/meetings.ts';
import { s } from '../src/content/types.ts';

const packs = [meetings];

/** The lemma's first four letters: matches inflected forms like "postponed" or "priorities". */
const stem = (lemma: string) => lemma.toLowerCase().slice(0, 4);
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
/** Stems of the lemma's content words (four letters or more): "on track" gives ["trac"]. */
const keyStems = (lemma: string) =>
  lemma
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((part) => part.length >= 4)
    .map((part) => part.slice(0, 4));

describe('s()', () => {
  it('returns the sentence without brackets and the gap range', () => {
    const sentence = s('Could you [elaborate] on that?');
    expect(sentence.text).toBe('Could you elaborate on that?');
    expect(sentence.text.slice(...sentence.gap)).toBe('elaborate');
  });

  it('rejects a sentence without exactly one gap', () => {
    expect(() => s('No gap here.')).toThrow();
    expect(() => s('[Two] [gaps].')).toThrow();
  });
});

describe.each(packs)('pack $id', (pack) => {
  it('has 30 words with unique ids', () => {
    const ids = pack.words.map((w) => w.id);
    expect(ids).toHaveLength(30);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps words within the pack levels and topic', () => {
    for (const word of pack.words) {
      expect(pack.levels, word.id).toContain(word.level);
      expect(word.topics, word.id).toContain(pack.topic);
    }
  });

  describe.each(pack.words)('$id', (word) => {
    it('has an id made from the lemma', () => {
      expect(word.id).toBe(word.lemma.toLowerCase().replace(/\s+/g, '-'));
    });

    it('has a plain definition under 15 words that does not give the word away', () => {
      expect(wordCount(word.definition)).toBeLessThan(15);
      for (const key of keyStems(word.lemma)) {
        expect(word.definition.toLowerCase()).not.toContain(key);
      }
    });

    it('has an IPA transcription and a Vietnamese gloss', () => {
      expect(word.ipa).toMatch(/^\/.+\/$/);
      expect(word.vi.trim()).not.toBe('');
    });

    it('has collocations that use the word', () => {
      expect(word.collocations.length).toBeGreaterThanOrEqual(2);
      for (const c of word.collocations) expect(c.toLowerCase()).toContain(stem(word.lemma));
    });

    it('has two or three sentences whose gap is a form of the word', () => {
      expect(word.sentences.length).toBeGreaterThanOrEqual(2);
      expect(word.sentences.length).toBeLessThanOrEqual(3);
      for (const { text, gap } of word.sentences) {
        expect(
          text
            .slice(...gap)
            .toLowerCase()
            .startsWith(stem(word.lemma)),
          text,
        ).toBe(true);
      }
    });

    it('has three distinct confusables that are not the word', () => {
      expect(word.confusables).toHaveLength(3);
      expect(new Set(word.confusables).size).toBe(3);
      expect(word.confusables).not.toContain(word.lemma);
    });
  });
});
