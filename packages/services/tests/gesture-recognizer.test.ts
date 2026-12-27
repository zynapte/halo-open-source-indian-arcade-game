import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InputEvent } from '@halo/game-sdk';
import { GestureRecognizer } from '../src/input/gesture-recognizer';

function setup(): { events: InputEvent[]; recognizer: GestureRecognizer } {
  const events: InputEvent[] = [];
  return { events, recognizer: new GestureRecognizer((event) => events.push(event)) };
}

const types = (events: InputEvent[]): string[] => events.map((event) => event.type);

describe('GestureRecognizer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('detects a tap within the time and movement limits', () => {
    const { events, recognizer } = setup();
    recognizer.feed({ type: 'down', x: 100, y: 100, t: 0 });
    recognizer.feed({ type: 'up', x: 102, y: 101, t: 100 });
    expect(events).toEqual([{ type: 'tap', x: 102, y: 101 }]);
  });

  it('does not tap when released after 250 ms', () => {
    const { events, recognizer } = setup();
    recognizer.feed({ type: 'down', x: 0, y: 0, t: 0 });
    recognizer.feed({ type: 'up', x: 0, y: 0, t: 251 });
    expect(types(events)).not.toContain('tap');
  });

  it('treats exactly 10 px of movement as still a tap, 11 px as a drag', () => {
    const tap = setup();
    tap.recognizer.feed({ type: 'down', x: 0, y: 0, t: 0 });
    tap.recognizer.feed({ type: 'up', x: 10, y: 0, t: 50 });
    expect(types(tap.events)).toEqual(['tap']);

    const drag = setup();
    drag.recognizer.feed({ type: 'down', x: 0, y: 0, t: 0 });
    drag.recognizer.feed({ type: 'move', x: 11, y: 0, t: 20 });
    expect(types(drag.events)).toEqual(['dragStart']);
  });

  it.each([
    ['right', { x: 50, y: 100 }, { x: 130, y: 105 }],
    ['left', { x: 130, y: 100 }, { x: 50, y: 105 }],
    ['down', { x: 100, y: 50 }, { x: 105, y: 130 }],
    ['up', { x: 100, y: 130 }, { x: 105, y: 50 }],
  ] as const)('detects a swipe %s', (direction, start, end) => {
    const { events, recognizer } = setup();
    recognizer.feed({ type: 'down', x: start.x, y: start.y, t: 0 });
    recognizer.feed({ type: 'up', x: end.x, y: end.y, t: 200 });
    expect(events.find((event) => event.type === 'swipe')).toMatchObject({ direction });
  });

  it('ignores movement shorter than 24 px and slower than 600 ms as a swipe', () => {
    const short = setup();
    short.recognizer.feed({ type: 'down', x: 0, y: 0, t: 0 });
    short.recognizer.feed({ type: 'up', x: 23, y: 0, t: 400 });
    expect(types(short.events)).not.toContain('swipe');

    const slow = setup();
    slow.recognizer.feed({ type: 'down', x: 0, y: 0, t: 0 });
    slow.recognizer.feed({ type: 'up', x: 100, y: 0, t: 601 });
    expect(types(slow.events)).not.toContain('swipe');
  });

  it('emits dragStart, dragMove and dragEnd for a drag', () => {
    const { events, recognizer } = setup();
    recognizer.feed({ type: 'down', x: 0, y: 0, t: 0 });
    recognizer.feed({ type: 'move', x: 30, y: 0, t: 40 });
    recognizer.feed({ type: 'move', x: 50, y: 0, t: 80 });
    recognizer.feed({ type: 'up', x: 50, y: 0, t: 900 });
    expect(types(events)).toEqual(['dragStart', 'dragMove', 'dragEnd']);
  });

  it('fires longPress after 500 ms and suppresses the tap', () => {
    const { events, recognizer } = setup();
    recognizer.feed({ type: 'down', x: 5, y: 5, t: 0 });
    vi.advanceTimersByTime(500);
    recognizer.feed({ type: 'up', x: 5, y: 5, t: 520 });
    expect(types(events)).toEqual(['longPress']);
  });

  it('cancels the long press when the finger moves away', () => {
    const { events, recognizer } = setup();
    recognizer.feed({ type: 'down', x: 0, y: 0, t: 0 });
    recognizer.feed({ type: 'move', x: 30, y: 0, t: 100 });
    vi.advanceTimersByTime(600);
    expect(types(events)).not.toContain('longPress');
  });

  it('emits nothing after a pointer cancel', () => {
    const { events, recognizer } = setup();
    recognizer.feed({ type: 'down', x: 0, y: 0, t: 0 });
    recognizer.feed({ type: 'cancel', x: 0, y: 0, t: 10 });
    recognizer.feed({ type: 'up', x: 0, y: 0, t: 20 });
    expect(events).toEqual([]);
  });
});
