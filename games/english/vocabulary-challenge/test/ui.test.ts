/**
 * The UI's plain TypeScript parts: the Sprint countdown and the word lookups. The screens
 * themselves are covered by e2e/vocabulary.spec.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { meetings } from '../src/content/meetings.ts';
import type { Question } from '../src/logic/questions.ts';
import { Countdown } from '../src/ui/countdown.ts';
import { levelRange, pairingFor, pickedWord, wordById } from '../src/ui/words.ts';

describe('Countdown', () => {
  // Node has no animation frames: stand in for them with 16 ms timeouts on the fake clock.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      setTimeout(() => callback(performance.now()), 16),
    );
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  function countdown() {
    const ticks: number[] = [];
    const onEnd = vi.fn();
    const timer = new Countdown((left) => ticks.push(left), onEnd);
    return { timer, ticks, onEnd };
  }

  it('counts down every frame, and calls onEnd once at zero', () => {
    const { timer, ticks, onEnd } = countdown();
    timer.start(1000);
    vi.advanceTimersByTime(500);
    expect(timer.left).toBe(500);
    // The last frame was at most one frame ago.
    expect((ticks.at(-1) ?? 0) - timer.left).toBeGreaterThanOrEqual(0);
    expect((ticks.at(-1) ?? 0) - timer.left).toBeLessThanOrEqual(16);
    expect(onEnd).not.toHaveBeenCalled();

    vi.advanceTimersByTime(600);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(ticks.at(-1)).toBe(0);
    expect(timer.left).toBe(0);
    vi.advanceTimersByTime(1000);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('stands still while paused, and carries on after', () => {
    const { timer, onEnd } = countdown();
    timer.start(1000);
    vi.advanceTimersByTime(400);
    timer.pause();
    const left = timer.left;
    vi.advanceTimersByTime(5000);
    expect(timer.left).toBe(left);
    expect(onEnd).not.toHaveBeenCalled();

    timer.resume();
    vi.advanceTimersByTime(left + 50);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('does nothing on resume once stopped', () => {
    const { timer, onEnd } = countdown();
    timer.start(1000);
    timer.stop();
    timer.resume();
    vi.advanceTimersByTime(2000);
    expect(timer.left).toBe(0);
    expect(onEnd).not.toHaveBeenCalled();
  });
});

describe('word lookups', () => {
  const agenda = meetings.words.find((w) => w.id === 'agenda');
  const approve = meetings.words.find((w) => w.id === 'approve');
  if (!agenda || !approve) throw new Error('The Meetings pack has changed');

  const gap: Question = {
    type: 'gap',
    wordId: 'agenda',
    text: 'Please send the agenda a day before the meeting.',
    span: [16, 22],
    options: ['agenda', 'approve', 'legend', 'agent'],
    answer: 0,
  };

  it('finds words by id across packs', () => {
    expect(wordById('agenda')).toBe(agenda);
    expect(wordById('no-such-word')).toBeUndefined();
  });

  it('explains a wrong pick when it is a word from a pack', () => {
    expect(pickedWord(gap, 1)).toBe(approve);
    // A confusable that isn't in any pack, the right answer, a timeout, or no pick known.
    expect(pickedWord(gap, 2)).toBeUndefined();
    expect(pickedWord(gap, 0)).toBeUndefined();
    expect(pickedWord(gap, null)).toBeUndefined();
    expect(pickedWord(gap, undefined)).toBeUndefined();
    expect(pickedWord(gap, 9)).toBeUndefined();
  });

  it('names the word a wrong meaning belongs to', () => {
    const meaning: Question = {
      ...gap,
      type: 'meaning',
      options: [agenda.definition, approve.definition, 'Something else entirely.'],
    };
    expect(pickedWord(meaning, 1)).toBe(approve);
    expect(pickedWord(meaning, 2)).toBeUndefined();
  });

  it('shows a pairing other than the one just asked', () => {
    const asked: Question = { ...gap, type: 'collocation', text: 'on the agenda', span: [7, 13] };
    expect(pairingFor(agenda, asked)).toBe('set the agenda');
    expect(pairingFor(agenda, gap)).toBe('on the agenda');
  });

  it('writes level ranges', () => {
    expect(levelRange(['B1', 'B2'])).toBe('B1–B2');
    expect(levelRange(['B2'])).toBe('B2');
    expect(levelRange([])).toBe('');
  });
});
