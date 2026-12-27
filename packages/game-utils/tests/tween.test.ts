import { describe, it, expect, vi } from 'vitest';
import { createTween, easings } from '../src/tween';

describe('createTween', () => {
  it('updates value and completes after duration', () => {
    const onUpdate = vi.fn();
    const onDone = vi.fn();

    const tween = createTween({
      from: 0,
      to: 100,
      durationMs: 1000,
      easing: 'linear',
      onUpdate,
      onDone,
    });

    expect(tween.completed).toBe(false);

    tween.tick(500);
    expect(onUpdate).toHaveBeenLastCalledWith(50);
    expect(tween.completed).toBe(false);

    const done = tween.tick(500);
    expect(done).toBe(true);
    expect(tween.completed).toBe(true);
    expect(onUpdate).toHaveBeenLastCalledWith(100);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it.each(Object.keys(easings))('%s starts at 0 and ends at 1', (name) => {
    const easing = easings[name];
    expect(easing?.(0)).toBeCloseTo(0, 10);
    expect(easing?.(1)).toBeCloseTo(1, 10);
  });

  it('easeOutBack overshoots past 1 before settling', () => {
    expect(easings['easeOutBack']?.(0.7)).toBeGreaterThan(1);
  });

  it('easeOutCubic is faster than linear at the start', () => {
    expect(easings['easeOutCubic']?.(0.25)).toBeGreaterThan(0.25);
  });
});
