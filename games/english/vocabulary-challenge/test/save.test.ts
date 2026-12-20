import { describe, expect, it } from 'vitest';
import { packs } from '../src/content/index.ts';
import type { Pack } from '../src/content/types.ts';
import { packProgress, reviewDeck } from '../src/logic/progress.ts';
import { isLastPrompt } from '../src/logic/round.ts';
import {
  advance,
  begin,
  emptySave,
  finish,
  parseSave,
  respond,
  type SaveData,
} from '../src/logic/save.ts';

const [pack] = packs as [Pack, ...Pack[]];
const today = '2026-12-20';

function playRound(save: SaveData, mode: 'relaxed' | 'sprint', miss: number[] = []) {
  let state = begin(save, pack, mode, today, 42);
  let step = 0;
  for (;;) {
    const round = state.round;
    if (!round) throw new Error('No round');
    const right = round.question.answer;
    const choice =
      miss.includes(step) && !round.prompts[round.index]?.retry ? (right + 1) % 4 : right;
    state = respond(state, pack, { choice, msLeft: 0, usedHint: false }, today).save;
    step += 1;
    if (isLastPrompt(state.round as NonNullable<SaveData['round']>)) break;
    state = advance(state, pack);
  }
  return finish(state);
}

describe('saved data', () => {
  it('starts empty, and reads garbage as empty', () => {
    expect(parseSave(undefined, packs)).toEqual(emptySave(pack.id));
    expect(parseSave('nope', packs)).toEqual(emptySave(pack.id));
    expect(parseSave({ words: 3, packs: [], choice: 'x' }, packs)).toEqual(emptySave(pack.id));
  });

  it('keeps valid entries and drops edited or broken ones', () => {
    const parsed = parseSave(
      {
        words: {
          agenda: { box: 2, due: '2026-12-21', seen: 2, misses: 0, lastCorrect: true },
          attend: { box: 9, due: '2026-12-21', seen: 2, misses: 0, lastCorrect: true },
          concern: { box: 1, due: 'tomorrow', seen: 1, misses: 1, lastCorrect: false },
          gone: { box: 1, due: '2026-12-20', seen: 1, misses: 0, lastCorrect: true },
        },
        packs: { [pack.id]: { stars: 2, best: { relaxed: 900, sprint: 'lots' } }, other: 5 },
        choice: { packId: 'no-such-pack', mode: 'sprint' },
        round: { packId: pack.id, prompts: 'broken' },
      },
      packs,
    );
    expect(Object.keys(parsed.words)).toEqual(['agenda', 'gone']);
    expect(parsed.packs).toEqual({ [pack.id]: { stars: 2, best: { relaxed: 900 } } });
    expect(parsed.choice).toEqual({ packId: pack.id, mode: 'sprint' });
    expect(parsed.round).toBeUndefined();
  });

  it('survives a save and a reload in the middle of a round', () => {
    let save = begin(emptySave(pack.id), pack, 'sprint', today, 3);
    save = respond(save, pack, { choice: 0, msLeft: 4000, usedHint: true }, today).save;
    const reloaded = parseSave(JSON.parse(JSON.stringify(save)), packs);
    expect(reloaded).toEqual(save);
  });

  it('drops a saved round whose words are no longer in the pack', () => {
    const save = begin(emptySave(pack.id), pack, 'relaxed', today, 3);
    const edited = JSON.parse(JSON.stringify(save));
    edited.round.prompts[0].wordId = 'removed-word';
    expect(parseSave(edited, packs).round).toBeUndefined();
  });
});

describe('playing rounds', () => {
  it('moves words between boxes on first tries only', () => {
    const { save } = playRound(emptySave(pack.id), 'relaxed', [0]);
    const boxes = Object.values(save.words).map((w) => w.box);
    expect(boxes).toHaveLength(10);
    expect(boxes.filter((b) => b === 1)).toHaveLength(10);
    const missed = Object.values(save.words).filter((w) => !w.lastCorrect);
    expect(missed).toHaveLength(1);
    expect(missed[0]?.seen).toBe(1);
  });

  it('records stars and the best score for each mode, and clears the round', () => {
    const first = playRound(emptySave(pack.id), 'relaxed', [0, 1, 2]);
    expect(first.previousBest).toBeUndefined();
    expect(first.summary).toMatchObject({ correct: 7, stars: 1 });
    expect(first.save.round).toBeUndefined();
    expect(first.save.packs[pack.id]).toEqual({ stars: 1, best: { relaxed: first.summary.score } });

    const second = playRound(first.save, 'relaxed');
    expect(second.previousBest).toBe(first.summary.score);
    expect(second.summary.score).toBeGreaterThan(first.summary.score);
    expect(second.save.packs[pack.id]).toEqual({
      stars: 3,
      best: { relaxed: second.summary.score },
    });

    const third = playRound(second.save, 'relaxed', [0, 1, 2, 3, 4, 5]);
    expect(third.save.packs[pack.id]).toEqual({
      stars: 3,
      best: { relaxed: second.summary.score },
    });
    expect(third.save.choice).toEqual({ packId: pack.id, mode: 'relaxed' });
  });

  it('refuses steps without a round', () => {
    const save = emptySave(pack.id);
    expect(() => respond(save, pack, { choice: 0, msLeft: 0, usedHint: false }, today)).toThrow();
    expect(() => advance(save, pack)).toThrow();
    expect(() => finish(save)).toThrow();
  });
});

describe('pack progress and the review deck', () => {
  it('counts seen, due and mastered words', () => {
    const words = {
      agenda: { box: 5, due: '2027-01-05', seen: 5, misses: 0, lastCorrect: true },
      approve: { box: 4, due: '2026-12-27', seen: 4, misses: 0, lastCorrect: true },
      attend: { box: 1, due: today, seen: 2, misses: 2, lastCorrect: false },
      concern: { box: 1, due: today, seen: 1, misses: 1, lastCorrect: false },
    };
    expect(packProgress(pack, words, { stars: 2, best: {} }, today)).toEqual({
      total: 30,
      seen: 4,
      due: 2,
      mastered: 2,
      mastery: 11 / 150,
      stars: 2,
    });
    expect(packProgress(pack, {}, undefined, today)).toMatchObject({
      seen: 0,
      mastery: 0,
      stars: 0,
    });
    expect(reviewDeck(packs, words).map((item) => item.word.id)).toEqual(['attend', 'concern']);
  });
});
