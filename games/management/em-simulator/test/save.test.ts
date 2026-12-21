import { describe, expect, it } from 'vitest';
import { act, newRun, options, type RunState } from '../src/logic/run.ts';
import { emptySave, parseSave, restore, withoutRun, withRun } from '../src/logic/save.ts';

/** Plays to the end with the first free choice each time. */
function playToEnd(seed: number): RunState {
  let run = newRun(seed, 'mentor');
  while (run.phase !== 'ended') {
    if (run.phase === 'focus') run = act(run, { type: 'focus', focus: 'focus-time' });
    else if (run.phase === 'friday') run = act(run, { type: 'next' });
    else {
      const free = options(run).find((o) => o.cost === 0);
      run = act(run, { type: 'choose', choice: free?.choice.id as string });
    }
  }
  return run;
}

/** Survives a trip through JSON, as it does in localStorage. */
const roundTrip = (value: unknown) => parseSave(JSON.parse(JSON.stringify(value)));

describe('saved data', () => {
  it('starts empty, and reads anything unexpected as empty', () => {
    expect(emptySave()).toEqual({ endings: [] });
    for (const value of [undefined, null, 3, 'x', [], { endings: 'trust' }]) {
      expect(parseSave(value)).toEqual({ endings: [] });
    }
  });

  it('keeps a run in progress through a reload', () => {
    let run = act(newRun(8, 'real'), { type: 'focus', focus: 'push' });
    run = act(run, { type: 'choose', choice: 'one-to-one' });
    const save = roundTrip(withRun(emptySave(), run));
    expect(save.run).toEqual({ seed: 8, mode: 'real', log: run.log });
    expect(restore(save.run as NonNullable<typeof save.run>)).toEqual(run);
  });

  it('adds the ending of a finished run to the endings found, once', () => {
    const end = playToEnd(3);
    const save = withRun(withRun({ endings: ['lost'] }, end), end);
    expect(save.endings).toContain(end.ending);
    expect(save.endings.filter((id) => id === end.ending)).toHaveLength(1);
    expect(roundTrip(save)).toEqual(save);
    expect(withoutRun(save)).toEqual({ endings: save.endings });
  });

  it('keeps only known endings, in the order of the list', () => {
    expect(parseSave({ endings: ['late', 'nope', 'trust', 'late'] }).endings).toEqual([
      'trust',
      'late',
    ]);
  });

  it('drops a run that no longer fits the scenes, and keeps the endings', () => {
    const endings = ['trust'];
    const broken = [
      {
        seed: 1,
        mode: 'real',
        log: [
          { type: 'focus', focus: 'push' },
          { type: 'choose', choice: 'gone' },
        ],
      },
      { seed: 1, mode: 'real', log: [{ type: 'next' }] },
      { seed: 1, mode: 'real', log: [{ type: 'focus', focus: 'holiday' }] },
      { seed: 1, mode: 'real', log: [{ type: 'choose' }] },
      { seed: 1, mode: 'real', log: ['next'] },
      { seed: -1, mode: 'real', log: [] },
      { seed: 1.5, mode: 'real', log: [] },
      { seed: 1, mode: 'easy', log: [] },
      { seed: 1, mode: 'real' },
      'run',
    ];
    for (const run of broken) expect(parseSave({ run, endings })).toEqual({ endings });
    expect(parseSave({ run: { seed: 1, mode: 'real', log: [] }, endings }).run).toEqual({
      seed: 1,
      mode: 'real',
      log: [],
    });
  });
});
