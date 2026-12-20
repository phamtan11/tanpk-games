import { describe, expect, it, vi } from 'vitest';
import { bindPageLifecycle, createPauseController, type PageEvents } from '../src/shell.ts';

function fakeGame() {
  return { pause: vi.fn(), resume: vi.fn() };
}

function fakePage() {
  const document = Object.assign(new EventTarget(), {
    visibilityState: 'visible' as DocumentVisibilityState,
  });
  const window = new EventTarget();
  const hide = () => {
    document.visibilityState = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const show = () => {
    document.visibilityState = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const leave = () => window.dispatchEvent(new Event('pagehide'));
  return { page: { document, window } as unknown as PageEvents, hide, show, leave };
}

describe('createPauseController', () => {
  it('pauses and resumes the game, and tells listeners', () => {
    const game = fakeGame();
    const controller = createPauseController(game);
    const listener = vi.fn();
    controller.subscribe(listener);

    controller.pause('player');
    expect(game.pause).toHaveBeenCalledTimes(1);
    expect(controller.state).toEqual({ paused: true, reason: 'player' });
    expect(listener).toHaveBeenLastCalledWith({ paused: true, reason: 'player' });

    controller.resume();
    expect(game.resume).toHaveBeenCalledTimes(1);
    expect(controller.state).toEqual({ paused: false });
  });

  it('ignores a second pause, except when leaving, which saves again', () => {
    const game = fakeGame();
    const controller = createPauseController(game);
    controller.pause('player');
    controller.pause('hidden');
    expect(game.pause).toHaveBeenCalledTimes(1);
    expect(controller.state.reason).toBe('player');
    controller.pause('leaving');
    expect(game.pause).toHaveBeenCalledTimes(2);
  });

  it('ignores resume when not paused', () => {
    const game = fakeGame();
    createPauseController(game).resume();
    expect(game.resume).not.toHaveBeenCalled();
  });

  it('stops telling a listener after it unsubscribes', () => {
    const controller = createPauseController(fakeGame());
    const listener = vi.fn();
    controller.subscribe(listener)();
    controller.pause('player');
    expect(listener).not.toHaveBeenCalled();
  });

  it('still counts as paused if the game throws while pausing', () => {
    const controller = createPauseController({
      pause: () => {
        throw new Error('game bug');
      },
      resume: vi.fn(),
    });
    expect(() => controller.pause('player')).toThrow('game bug');
    expect(controller.state.paused).toBe(true);
  });
});

describe('bindPageLifecycle', () => {
  it('pauses when the tab is hidden and does not resume by itself', () => {
    const game = fakeGame();
    const controller = createPauseController(game);
    const { page, hide, show } = fakePage();
    bindPageLifecycle(controller, page);

    hide();
    expect(controller.state).toEqual({ paused: true, reason: 'hidden' });
    show();
    expect(controller.state.paused).toBe(true);
    expect(game.resume).not.toHaveBeenCalled();
  });

  it('pauses, and so saves, when the page is being left', () => {
    const game = fakeGame();
    const controller = createPauseController(game);
    const { page, leave } = fakePage();
    bindPageLifecycle(controller, page);
    leave();
    expect(game.pause).toHaveBeenCalledTimes(1);
    expect(controller.state.reason).toBe('leaving');
  });

  it('stops listening when unbound', () => {
    const game = fakeGame();
    const { page, hide, leave } = fakePage();
    const unbind = bindPageLifecycle(createPauseController(game), page);
    unbind();
    hide();
    leave();
    expect(game.pause).not.toHaveBeenCalled();
  });
});
