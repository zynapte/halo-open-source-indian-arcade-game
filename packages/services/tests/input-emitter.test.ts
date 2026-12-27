import { describe, expect, it, vi } from 'vitest';
import { InputEmitter } from '../src/input/emitter';

describe('InputEmitter', () => {
  it('delivers only events of the subscribed type', () => {
    const emitter = new InputEmitter();
    const onTap = vi.fn();
    emitter.on('tap', onTap);
    emitter.emit({ type: 'tap', x: 1, y: 2 });
    emitter.emit({ type: 'longPress', x: 1, y: 2 });
    expect(onTap).toHaveBeenCalledTimes(1);
  });

  it('stops delivering after unsubscribe and while disabled', () => {
    const emitter = new InputEmitter();
    const onTap = vi.fn();
    const unsubscribe = emitter.on('tap', onTap);
    emitter.setEnabled(false);
    emitter.emit({ type: 'tap', x: 0, y: 0 });
    emitter.setEnabled(true);
    unsubscribe();
    emitter.emit({ type: 'tap', x: 0, y: 0 });
    expect(onTap).not.toHaveBeenCalled();
  });
});
