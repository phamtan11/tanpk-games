import { createRng } from '@tanpk-games/platform';
import { describe, expect, it } from 'vitest';
import { packs } from '../src/content/index.ts';
import type { Pack, Word } from '../src/content/types.ts';
import {
  buildQuestion,
  findWord,
  OPTION_COUNT,
  QUESTION_TYPES,
  retryType,
  typesFor,
  wordDistractors,
} from '../src/logic/questions.ts';
import type { StairLevel } from '../src/logic/staircase.ts';

const [meetings] = packs as [Pack, ...Pack[]];
const word = (id: string): Word => {
  const found = meetings.words.find((w) => w.id === id);
  if (!found) throw new Error(id);
  return found;
};
const levels: StairLevel[] = [0, 1, 2];

describe('findWord', () => {
  it('finds whole words only, ignoring case', () => {
    expect(findWord('Raise a concern', 'raise')).toEqual([0, 5]);
    expect(findWord('stay on track', 'on track')).toEqual([5, 13]);
    expect(findWord('a deprecated API', 'deprecate')).toBeUndefined();
    expect(findWord('the agendas', 'agenda')).toBeUndefined();
    expect(findWord('a follow-up email', 'follow up')).toBeUndefined();
  });
});

describe('every question for every word', () => {
  const cases = packs.flatMap((pack) =>
    pack.words.flatMap((w) =>
      QUESTION_TYPES.flatMap((type) => levels.map((level) => ({ pack, w, type, level }))),
    ),
  );

  it(`builds ${cases.length} questions with four distinct options and one right answer`, () => {
    for (const { pack, w, type, level } of cases) {
      const q = buildQuestion(w, type, pack, level, createRng(`${w.id}:${type}:${level}`));
      const where = `${w.id} ${type} level ${level}`;
      expect(q.type, where).toBe(type);
      expect(q.options, where).toHaveLength(OPTION_COUNT);
      expect(new Set(q.options.map((o) => o.toLowerCase())).size, where).toBe(OPTION_COUNT);
      const right = type === 'meaning' ? w.definition : w.lemma;
      expect(q.options[q.answer], where).toBe(right);
      const shown = q.text.slice(...q.span).toLowerCase();
      if (type === 'meaning')
        expect(
          w.sentences.map((x) => x.text),
          where,
        ).toContain(q.text);
      else expect(shown, where).toBe(w.lemma.toLowerCase());
    }
  });
});

describe('the staircase', () => {
  const agenda = word('agenda');

  it('starts with options of another part of speech, never idioms', () => {
    for (let seed = 0; seed < 20; seed++) {
      const options = wordDistractors(agenda, meetings, 0, createRng(seed));
      for (const option of options) {
        const other = meetings.words.find((w) => w.lemma === option);
        expect(other?.pos).not.toBe('noun');
        expect(other?.pos).not.toBe('phrase');
      }
    }
  });

  it('adds one of the word’s confusables at level 1, and uses all three at level 2', () => {
    const level1 = wordDistractors(agenda, meetings, 1, createRng(1));
    expect(level1.filter((o) => agenda.confusables.includes(o))).toHaveLength(1);
    expect(wordDistractors(agenda, meetings, 2, createRng(1)).sort()).toEqual(
      [...agenda.confusables].sort(),
    );
  });

  it('uses definitions of the same part of speech from level 1', () => {
    const approve = word('approve');
    const q = buildQuestion(approve, 'meaning', meetings, 1, createRng(3));
    const wrong = q.options.filter((_, i) => i !== q.answer);
    for (const definition of wrong) {
      expect(meetings.words.find((w) => w.definition === definition)?.pos).toBe('verb');
    }
  });
});

describe('buildQuestion', () => {
  it('is the same question for the same seed', () => {
    const a = buildQuestion(word('postpone'), 'gap', meetings, 2, createRng('x'));
    const b = buildQuestion(word('postpone'), 'gap', meetings, 2, createRng('x'));
    expect(a).toEqual(b);
  });

  it('falls back to a meaning question when a word lacks the base form', () => {
    const odd: Word = {
      ...word('agenda'),
      sentences: [{ text: 'Two agendas.', gap: [4, 11] }],
      collocations: ['agendas'],
    };
    expect(typesFor(odd)).toEqual(['meaning']);
    expect(buildQuestion(odd, 'gap', meetings, 0, createRng(1)).type).toBe('meaning');
  });
});

describe('retryType', () => {
  it('brings a missed word back as another type', () => {
    for (const type of QUESTION_TYPES) expect(retryType(word('agenda'), type)).not.toBe(type);
  });
});
