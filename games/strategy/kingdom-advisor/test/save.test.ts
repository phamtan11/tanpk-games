import { describe, expect, it } from 'vitest';
import { apply, current, draftPolicy, start, type ReignState } from '../src/logic/reign.ts';
import { emptySave, parseSave, restore, withoutReign, withReign } from '../src/logic/save.ts';
import { title } from '../src/logic/summary.ts';
import { play, weigh } from './simulate.ts';

/** Survives a trip through JSON, as it does in localStorage. */
const roundTrip = (value: unknown) => parseSave(JSON.parse(JSON.stringify(value)));

/** A reign a season and a half in: a decision, the policy, and the next season's council. */
function underway(): ReignState {
  let s = start(8);
  s = apply(s, { type: 'decide', option: current(s)!.event.options[0]!.id });
  s = apply(s, { type: 'end', policy: { ...draftPolicy(s), tax: 'high', army: 'raise' } });
  return s;
}

describe('saved data', () => {
  it('starts empty, and reads anything unexpected as empty', () => {
    expect(emptySave()).toEqual({ titles: [] });
    for (const value of [undefined, null, 3, 'x', [], { titles: 'golden' }]) {
      expect(parseSave(value)).toEqual({ titles: [] });
    }
  });

  it('keeps a reign in progress through a reload', () => {
    const s = underway();
    const save = roundTrip(withReign(emptySave(), s));
    expect(save.reign).toEqual({ seed: 8, log: s.log });
    expect(restore(save.reign!)).toEqual(s);
  });

  it('adds the title of a finished reign to the titles earned, once', () => {
    const s = play(9, weigh);
    const earned = title(s).id;
    const save = withReign(withReign({ titles: ['overthrown'] }, s), s);
    expect(save.titles).toContain(earned);
    expect(save.titles.filter((id) => id === earned)).toHaveLength(1);
    expect(roundTrip(save)).toEqual(save);
    expect(withoutReign(save)).toEqual({ titles: save.titles });
    expect(withReign(emptySave(), underway()).titles).toEqual([]);
  });

  it('keeps only known titles, in the order of the list', () => {
    expect(parseSave({ titles: ['lucky', 'nope', 'golden', 'lucky'] }).titles).toEqual([
      'golden',
      'lucky',
    ]);
  });

  it('drops a reign it cannot read or replay', () => {
    const { log } = underway();
    const broken = [
      { seed: -1, log },
      { seed: 1.5, log },
      { seed: '8', log },
      { seed: 8, log: 'x' },
      { seed: 8, log: [...log, { type: 'jump' }] },
      { seed: 8, log: [...log, { type: 'decide', option: 3 }] },
      { seed: 8, log: [...log, { type: 'end', policy: { tax: 'fair', army: 'hold' } }] },
      { seed: 8, log: [...log, { type: 'end', policy: { tax: 'none', army: 'hold', trade: {} } }] },
      {
        seed: 8,
        log: [...log, { type: 'end', policy: { tax: 'fair', army: 'hold', trade: { sael: 1 } } }],
      },
      { seed: 8, log: [...log, null] },
      // Well formed, but it no longer fits the reign: the council comes before the policy.
      { seed: 8, log: [...log, { type: 'next' }] },
      { seed: 8, log: [...log, { type: 'decide', option: 'nope' }] },
    ];
    for (const reign of broken) {
      expect(parseSave({ reign, titles: ['golden'] }), JSON.stringify(reign).slice(-80)).toEqual({
        titles: ['golden'],
      });
    }
  });

  it('reads every kind of action back', () => {
    let s = start(2);
    for (let i = 0; i < 4; i++) {
      while (s.phase === 'council')
        s = apply(s, { type: 'decide', option: current(s)!.event.options[1]!.id });
      s = apply(s, { type: 'end', policy: draftPolicy(s) });
    }
    s = apply(s, { type: 'next' });
    const save = roundTrip(withReign(emptySave(), s));
    expect(save.reign?.log.map((a) => a.type)).toContain('next');
    expect(restore(save.reign!)).toEqual(s);
  });
});
