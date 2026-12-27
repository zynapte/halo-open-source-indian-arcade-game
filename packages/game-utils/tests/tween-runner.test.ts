import { describe, expect, it, vi } from 'vitest';
import { createTweenRunner } from '../src/tween-runner';

const linear = { easing: 'linear' } as const;

describe('TweenRunner', () => {
  it('runs several tweens from one tick', () => {
    const runner = createTweenRunner();
    const a = vi.fn();
    const b = vi.fn();
    runner.add({ from: 0, to: 10, durationMs: 100, onUpdate: a, ...linear });
    runner.add({ from: 0, to: 100, durationMs: 200, onUpdate: b, ...linear });
    runner.tick(100);
    expect(a).toHaveBeenLastCalledWith(10);
    expect(b).toHaveBeenLastCalledWith(50);
    expect(runner.idle).toBe(false);
    runner.tick(100);
    expect(runner.idle).toBe(true);
  });

  it('holds a delayed tween until its start time, carrying the leftover time', () => {
    const runner = createTweenRunner();
    const update = vi.fn();
    runner.add({ from: 0, to: 10, durationMs: 100, delayMs: 50, onUpdate: update, ...linear });
    runner.tick(40);
    expect(update).not.toHaveBeenCalled();
    runner.tick(60);
    expect(update).toHaveBeenLastCalledWith(5);
  });

  it('fires whenIdle once, after the last tween (including delayed ones)', () => {
    const runner = createTweenRunner();
    const done = vi.fn();
    runner.add({ from: 0, to: 1, durationMs: 50, onUpdate: () => {}, ...linear });
    runner.add({ from: 0, to: 1, durationMs: 50, delayMs: 100, onUpdate: () => {}, ...linear });
    runner.whenIdle(done);
    runner.tick(60);
    expect(done).not.toHaveBeenCalled();
    runner.tick(100);
    expect(done).toHaveBeenCalledTimes(1);
    runner.tick(100);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('whenIdle runs immediately when nothing is running', () => {
    const done = vi.fn();
    createTweenRunner().whenIdle(done);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('clear drops tweens and pending callbacks without firing them', () => {
    const runner = createTweenRunner();
    const done = vi.fn();
    const onDone = vi.fn();
    runner.add({ from: 0, to: 1, durationMs: 10, onUpdate: () => {}, onDone, ...linear });
    runner.whenIdle(done);
    runner.clear();
    runner.tick(100);
    expect(runner.idle).toBe(true);
    expect(done).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('keeps tweens that are added from a completion callback', () => {
    const runner = createTweenRunner();
    const chained = vi.fn();
    runner.add({
      from: 0,
      to: 1,
      durationMs: 10,
      onUpdate: () => {},
      onDone: () => runner.add({ from: 0, to: 1, durationMs: 10, onUpdate: chained, ...linear }),
      ...linear,
    });
    runner.tick(10);
    expect(runner.idle).toBe(false);
    runner.tick(10);
    expect(chained).toHaveBeenLastCalledWith(1);
    expect(runner.idle).toBe(true);
  });
});
