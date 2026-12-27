import { describe, expect, it } from 'vitest';
import { ShakeMeter } from '../src/shake';

function shakeFor(meter: ShakeMeter, ms: number): void {
  for (let t = 0, s = 1; t < ms; t += 16, s = -s) meter.feed(0, 15 * s, 0, 16);
}

describe('ShakeMeter', () => {
  it('ignores a phone lying still or moving gently', () => {
    const m = new ShakeMeter();
    for (let i = 0; i < 100; i += 1) m.feed(0, 0, 9.8 + (i % 2) * 0.2, 16);
    expect(m.power).toBe(0);
    expect(m.takeRelease()).toBeNull();
  });

  it('fills with vigorous shaking, more the longer it lasts', () => {
    const short = new ShakeMeter();
    const long = new ShakeMeter();
    shakeFor(short, 200);
    shakeFor(long, 1200);
    expect(short.power).toBeGreaterThan(0);
    expect(long.power).toBeGreaterThan(short.power);
    expect(long.power).toBeLessThanOrEqual(1);
  });

  it('reports the peak once, only after the shaking stops', () => {
    const m = new ShakeMeter();
    shakeFor(m, 800);
    expect(m.takeRelease()).toBeNull();
    m.update(500);
    const peak = m.takeRelease();
    expect(peak).toBeGreaterThan(0.3);
    expect(m.takeRelease()).toBeNull();
    expect(m.power).toBe(0);
  });

  it('fades when still and ignores shakes too weak to count', () => {
    const m = new ShakeMeter();
    m.nudge(0.05);
    m.update(1000);
    expect(m.power).toBe(0);
    expect(m.takeRelease()).toBeNull();
  });
});
