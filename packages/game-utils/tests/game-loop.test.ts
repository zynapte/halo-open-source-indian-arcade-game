import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameLoop } from '../src/game-loop';

/** Fake requestAnimationFrame: frames only run when the test calls `flush(timestamp)`. */
function installFakeRaf(): { flush: (now: number) => void; pending: () => boolean } {
  let callback: FrameRequestCallback | null = null;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    callback = cb;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    callback = null;
  });
  return {
    flush(now) {
      const run = callback;
      callback = null;
      run?.(now);
    },
    pending: () => callback !== null,
  };
}

describe('createGameLoop', () => {
  let raf: ReturnType<typeof installFakeRaf>;
  beforeEach(() => {
    raf = installFakeRaf();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('reports running state through start, pause, resume and stop', () => {
    const loop = createGameLoop({ update: vi.fn() });
    expect(loop.running).toBe(false);
    loop.start();
    expect(loop.running).toBe(true);
    loop.pause();
    expect(loop.running).toBe(false);
    loop.resume();
    expect(loop.running).toBe(true);
    loop.stop();
    expect(loop.running).toBe(false);
    expect(raf.pending()).toBe(false);
  });

  it('advances in fixed steps and renders with the leftover alpha', () => {
    const update = vi.fn();
    const render = vi.fn();
    createGameLoop({ update, render, stepMs: 10 }).start();
    raf.flush(0);
    raf.flush(35);
    expect(update).toHaveBeenCalledTimes(3);
    expect(update).toHaveBeenCalledWith(10);
    expect(render).toHaveBeenLastCalledWith(0.5);
  });

  it('clamps a long stall so the game does not fast-forward', () => {
    const update = vi.fn();
    createGameLoop({ update, stepMs: 10, maxFrameMs: 50 }).start();
    raf.flush(0);
    raf.flush(10_000);
    expect(update).toHaveBeenCalledTimes(5);
  });

  it('does not tick while paused and ignores the paused time on resume', () => {
    const update = vi.fn();
    const loop = createGameLoop({ update, stepMs: 10 });
    loop.start();
    raf.flush(0);
    loop.pause();
    raf.flush(5_000);
    expect(update).not.toHaveBeenCalled();
    loop.resume();
    raf.flush(5_010);
    raf.flush(5_020);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
