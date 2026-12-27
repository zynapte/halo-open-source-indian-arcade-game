import { clamp } from '@halo/game-utils';
/** Moving from the first frame and still accelerating as it leaves. */
export function easeLaunch(t: number): number {
  return 0.5 * t + 0.5 * t * t;
}

/** Damped harmonic spring: compresses, rebounds, and settles */
export function dampedSpring(progress: number, decay = 6.2, freq = 6.5): number {
  const p = clamp(progress, 0, 1);
  return Math.exp(-decay * p) * Math.sin(p * Math.PI * freq);
}
