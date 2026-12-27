import { describe, expect, it, vi } from 'vitest';
import { CONFIG } from '../src/config';
import { actionForKey, Controller } from '../src/controller';

function setup() {
  const sink = { moveHorizontal: vi.fn(), drop: vi.fn(), rotate: vi.fn(), hold: vi.fn() };
  const controller = new Controller(sink);
  controller.enabled = true;
  return { sink, controller };
}

describe('Controller', () => {
  it('fires once on press, waits for DAS, then repeats at ARR', () => {
    const { sink, controller } = setup();
    controller.press('left');
    expect(sink.moveHorizontal).toHaveBeenCalledTimes(1);
    controller.update(CONFIG.dasMs - 1);
    expect(sink.moveHorizontal).toHaveBeenCalledTimes(1);
    controller.update(1);
    expect(sink.moveHorizontal).toHaveBeenCalledTimes(2);
    controller.update(CONFIG.arrMs * 3);
    expect(sink.moveHorizontal).toHaveBeenCalledTimes(5);
    expect(sink.moveHorizontal).toHaveBeenLastCalledWith(-1);
  });

  it('stops repeating on release and the newest direction wins', () => {
    const { sink, controller } = setup();
    controller.press('left');
    controller.press('right');
    controller.update(CONFIG.dasMs);
    expect(sink.moveHorizontal).toHaveBeenLastCalledWith(1);
    controller.release('right');
    sink.moveHorizontal.mockClear();
    controller.update(1000);
    expect(sink.moveHorizontal).not.toHaveBeenCalled();
  });

  it('tracks soft drop as held state', () => {
    const { controller } = setup();
    controller.press('down');
    expect(controller.softDrop).toBe(true);
    controller.release('down');
    expect(controller.softDrop).toBe(false);
  });

  it('ignores everything while disabled and clears on releaseAll', () => {
    const { sink, controller } = setup();
    controller.enabled = false;
    controller.press('left');
    controller.press('drop');
    expect(sink.moveHorizontal).not.toHaveBeenCalled();
    expect(sink.drop).not.toHaveBeenCalled();
    controller.enabled = true;
    controller.press('down');
    controller.releaseAll();
    expect(controller.softDrop).toBe(false);
  });

  it('maps real KeyboardEvent.key values', () => {
    expect(actionForKey('ArrowLeft')).toBe('left');
    expect(actionForKey(' ')).toBe('drop');
    expect(actionForKey('z')).toBe('rotateCCW');
    expect(actionForKey('c')).toBe('hold');
    expect(actionForKey('q')).toBeUndefined();
  });

  it('one-shot actions reach the sink', () => {
    const { sink, controller } = setup();
    controller.press('rotateCW');
    controller.press('rotateCCW');
    controller.press('hold');
    controller.press('drop');
    expect(sink.rotate.mock.calls).toEqual([[1], [-1]]);
    expect(sink.hold).toHaveBeenCalled();
    expect(sink.drop).toHaveBeenCalled();
  });
});
