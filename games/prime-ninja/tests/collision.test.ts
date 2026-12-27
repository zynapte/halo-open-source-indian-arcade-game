import { describe, expect, it } from 'vitest';
import { segmentIntersectsCircle, sliceAngle } from '../src/logic/collision';

describe('Prime Ninja - Collision Logic', () => {
  it('detects line segment intersecting circle', () => {
    const center = { x: 100, y: 100 };
    expect(segmentIntersectsCircle({ x: 50, y: 100 }, { x: 150, y: 100 }, center, 40)).toBe(true);
    expect(segmentIntersectsCircle({ x: 50, y: 130 }, { x: 150, y: 130 }, center, 40)).toBe(true);
    expect(segmentIntersectsCircle({ x: 50, y: 160 }, { x: 150, y: 160 }, center, 40)).toBe(false);
    expect(segmentIntersectsCircle({ x: 10, y: 100 }, { x: 50, y: 100 }, center, 40)).toBe(false);
    expect(segmentIntersectsCircle({ x: 105, y: 105 }, { x: 105, y: 105 }, center, 40)).toBe(true);
  });

  it('calculates slice angle accurately', () => {
    expect(sliceAngle({ x: 0, y: 0 }, { x: 100, y: 0 })).toBeCloseTo(0);
    expect(sliceAngle({ x: 0, y: 0 }, { x: 0, y: 100 })).toBeCloseTo(Math.PI / 2);
  });
});
