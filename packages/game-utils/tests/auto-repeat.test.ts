import { describe, expect, it, vi } from 'vitest';
import { AutoRepeat } from '../src/auto-repeat';

const timing = { dasMs: 100, arrMs: 20 };

describe('AutoRepeat', () => {
  it('fires on press, waits for DAS, then repeats at ARR', () => {
    const repeat = new AutoRepeat(timing);
    const fire = vi.fn();
    repeat.press(fire);
    expect(fire).toHaveBeenCalledTimes(1);
    repeat.update(99, fire);
    expect(fire).toHaveBeenCalledTimes(1);
    repeat.update(1, fire);
    expect(fire).toHaveBeenCalledTimes(2);
    repeat.update(60, fire);
    expect(fire).toHaveBeenCalledTimes(5);
  });

  it('ignores a second press while held and stops after release', () => {
    const repeat = new AutoRepeat(timing);
    const fire = vi.fn();
    repeat.press(fire);
    repeat.press(fire);
    expect(fire).toHaveBeenCalledTimes(1);
    expect(repeat.pressed).toBe(true);
    repeat.release();
    repeat.update(1000, fire);
    expect(fire).toHaveBeenCalledTimes(1);
    expect(repeat.pressed).toBe(false);
  });

  it('starts over with a fresh DAS after a release', () => {
    const repeat = new AutoRepeat(timing);
    const fire = vi.fn();
    repeat.press(fire);
    repeat.update(500, fire);
    repeat.release();
    fire.mockClear();
    repeat.press(fire);
    repeat.update(99, fire);
    expect(fire).toHaveBeenCalledTimes(1);
  });
});
