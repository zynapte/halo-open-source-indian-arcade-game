import { describe, expect, it } from 'vitest';
import { cardAt, computeLayout } from '../src/view/layout';

const view = { width: 390, height: 844, top: 64, bottom: 828 };

describe('layout', () => {
  it.each([8, 12, 16, 20, 24, 28, 32])(
    'fits %i cards inside the screen without overlap',
    (count) => {
      const { cards } = computeLayout(view, count);
      expect(cards).toHaveLength(count);
      for (const c of cards) {
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.x + c.w).toBeLessThanOrEqual(view.width);
        expect(c.y).toBeGreaterThan(view.top);
        expect(c.y + c.h).toBeLessThanOrEqual(view.bottom);
      }
      for (let i = 0; i < count; i += 1) {
        for (let j = i + 1; j < count; j += 1) {
          const a = cards[i]!;
          const b = cards[j]!;
          const apart =
            a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
          expect(apart).toBe(true);
        }
      }
    },
  );

  it('uses most of the screen even for a small board, and finds the card under a tap', () => {
    const { cards } = computeLayout(view, 8);
    const used = Math.max(...cards.map((c) => c.y + c.h)) - Math.min(...cards.map((c) => c.y));
    expect(used).toBeGreaterThan((view.bottom - view.top) * 0.6);
    const first = cards[0]!;
    expect(cardAt({ header: { x: 0, y: 0, w: 0, h: 0 }, cards }, first.x + 5, first.y + 5)).toBe(0);
    expect(cardAt({ header: { x: 0, y: 0, w: 0, h: 0 }, cards }, -5, -5)).toBe(-1);
  });
});
