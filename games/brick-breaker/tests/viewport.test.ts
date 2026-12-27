import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { computeViewport, fieldHeightFor } from '../src/view/viewport';

describe('viewport', () => {
  it('fits the whole play field inside the drawing area of a phone', () => {
    const view = { width: 390, height: 844, top: 108, bottom: 810 };
    const { scale, offsetX, offsetY } = computeViewport(view);
    expect(scale).toBeGreaterThan(0.85);
    expect(offsetX).toBeGreaterThanOrEqual(0);
    expect(offsetY).toBeGreaterThanOrEqual(view.top);
    expect(offsetY + fieldHeightFor(view) * scale).toBeLessThanOrEqual(view.bottom + 1);
    expect(CONFIG.viewWidth * scale).toBeLessThanOrEqual(view.width + 0.5);
  });
});
