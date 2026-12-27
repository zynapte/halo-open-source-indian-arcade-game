import { describe, expect, it } from 'vitest';
import {
  apply,
  axisAngle,
  faceNormal,
  faceToward,
  IDENTITY,
  mul,
  rotX,
  rotY,
} from '../src/view/cube';

describe('cube math', () => {
  it('turns every face toward the viewer', () => {
    for (let value = 1; value <= 6; value += 1) {
      const n = apply(faceToward(value), faceNormal(value));
      expect(n[0]).toBeCloseTo(0, 6);
      expect(n[1]).toBeCloseTo(0, 6);
      expect(n[2]).toBeCloseTo(1, 6);
    }
  });

  it('puts opposite faces on opposite sides and numbers them to add to seven', () => {
    for (const [a, b] of [
      [1, 6],
      [2, 5],
      [3, 4],
    ] as const) {
      const sum = faceNormal(a).map((v, i) => v + (faceNormal(b)[i] ?? 0));
      expect(sum).toEqual([0, 0, 0]);
      expect(a + b).toBe(7);
    }
  });

  it('composes rotations without stretching, and a zero turn is the identity', () => {
    const rounded = axisAngle([1, 2, 3], 0).map((x) => Math.round(x * 1e6) / 1e6);
    expect(rounded).toEqual(IDENTITY);
    const v = apply(mul(rotX(0.4), rotY(0.7)), [1, 0, 0]);
    expect(Math.hypot(...v)).toBeCloseTo(1, 9);
  });
});
