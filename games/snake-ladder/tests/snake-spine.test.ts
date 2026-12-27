import { describe, expect, it } from 'vitest';
import { buildSpine, edges, halfWidth } from '../src/view/snake-spine';

const input = { head: { x: 100, y: 40 }, tail: { x: 60, y: 300 }, cell: 36, time: 0, phase: 0 };

describe('snake spine', () => {
  it('starts on the head, ends on the tail and tapers', () => {
    const spine = buildSpine(input);
    expect(spine.pts[0]).toEqual(input.head);
    const last = spine.pts.at(-1);
    expect(last?.x).toBeCloseTo(input.tail.x, 3);
    expect(last?.y).toBeCloseTo(input.tail.y, 3);
    expect(halfWidth(0.3, 10)).toBeGreaterThan(halfWidth(0.9, 10));
    expect(spine.half[0]).toBeGreaterThan(spine.half.at(-1) ?? 0);
  });

  it('slithers: the body shape changes as time passes', () => {
    const a = buildSpine(input);
    const b = buildSpine({ ...input, time: 0.7 });
    expect(a.pts[20]).not.toEqual(b.pts[20]);
  });

  it('gives each edge point the right distance from the centre line', () => {
    const spine = buildSpine(input);
    const { left, right } = edges(spine);
    const mid = 15;
    const w = Math.hypot(
      (left[mid]?.x ?? 0) - (right[mid]?.x ?? 0),
      (left[mid]?.y ?? 0) - (right[mid]?.y ?? 0),
    );
    expect(w).toBeCloseTo((spine.half[mid] ?? 0) * 2, 3);
  });
});
