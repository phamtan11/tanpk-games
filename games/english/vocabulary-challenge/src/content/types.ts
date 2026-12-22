/**
 * Vocabulary content model, as in docs/first-games-concept.md ("Content model").
 * Content only: no game logic lives here.
 */

export type TopicId = 'meetings' | 'code-review' | 'product' | 'incidents' | 'client-emails';
export type Level = 'B1' | 'B2' | 'C1';
export type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrase';

/** A work sentence; `gap` is the [start, end) character range of the word being tested. */
export interface Sentence {
  text: string;
  gap: [number, number];
}

export interface Word {
  /** Permanent: progress is stored against it. */
  id: string;
  lemma: string;
  /**
   * How the word is used in its sentences: a phrasal verb ("wrap up") is a verb and a compound
   * noun ("root cause") a noun. 'phrase' is for idioms that fit several kinds of gap
   * ("on track"); they are never used as the easy wrong options.
   */
  pos: PartOfSpeech;
  /** British pronunciation. */
  ipa: string;
  level: Level;
  topics: TopicId[];
  /** Plain English, under 15 words, without the word itself. */
  definition: string;
  /** Vietnamese gloss. */
  vi: string;
  /** Natural pairings, each containing a form of the word. */
  collocations: string[];
  /** Two or three sentences you'd hear at work. Exactly one option must fit each gap. */
  sentences: Sentence[];
  /** Plausible wrong options: same part of speech, similar form or meaning. */
  confusables: string[];
}

export interface Pack {
  id: string;
  title: string;
  topic: TopicId;
  levels: Level[];
  /** 'draft' until a fluent speaker has reviewed every word, gloss and sentence. */
  status: 'draft' | 'reviewed';
  words: Word[];
}

/** The words a round draws from: a pack, or every pack for the daily challenge. */
export type WordSet = Pick<Pack, 'id' | 'words'>;

/**
 * Writes a sentence with the tested word in square brackets, and returns it with the gap
 * range: `s('Could you [elaborate] on that?')` → { text: 'Could you elaborate on that?', gap: [10, 19] }.
 */
export function s(marked: string): Sentence {
  const start = marked.indexOf('[');
  const end = marked.indexOf(']');
  if (start < 0 || end < start || marked.indexOf('[', start + 1) >= 0) {
    throw new Error(`Mark exactly one gap with [ ]: ${marked}`);
  }
  const text = marked.slice(0, start) + marked.slice(start + 1, end) + marked.slice(end + 1);
  return { text, gap: [start, end - 1] };
}
