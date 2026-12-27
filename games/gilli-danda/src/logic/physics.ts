import { CONFIG } from '../config';

/** Triangle wave 0 -> 1 -> 0 with the given period; the tip meter marker. */
export function meterPos(timeMs: number, periodMs: number): number {
  const phase = (timeMs % periodMs) / periodMs;
  return phase < 0.5 ? phase * 2 : 2 - phase * 2;
}

/** 1 when the marker is dead centre, 0 at either end. */
export const tipQuality = (pos: number): number => Math.max(0, 1 - Math.abs(pos - 0.5) * 2);

/** Upward speed (m/s) the tip gives the gilli. */
export const tipSpeed = (quality: number): number =>
  CONFIG.tipSpeedBase + CONFIG.tipSpeedRange * quality;

export const heightAt = (vy0: number, t: number): number =>
  Math.max(0, vy0 * t - 0.5 * CONFIG.gravity * t * t);

/** Seconds until the gilli is back on the ground. */
export const airTime = (vy0: number): number => (2 * vy0) / CONFIG.gravity;

export const apexHeight = (vy0: number): number => (vy0 * vy0) / (2 * CONFIG.gravity);

/** Time on the way down when the gilli passes the hitting height. */
export function hitTime(vy0: number): number {
  const g = CONFIG.gravity;
  const h = Math.min(CONFIG.hitHeight, apexHeight(vy0) * 0.95);
  return (vy0 + Math.sqrt(vy0 * vy0 - 2 * g * h)) / g;
}

export interface Flight {
  speed: number;
  angle: number;
  hangS: number;
  distance: number;
  apex: number;
}

/** Swing timing -> how hard and at what angle the gilli is struck, then how far it carries. */
export function flightFor(
  timing: { swingT: number; hitT: number; quality: number },
  wind: number,
): Flight {
  const speed = CONFIG.swingSpeedBase + CONFIG.swingSpeedRange * timing.quality;
  const offset = Math.max(-1, Math.min(1, (timing.swingT - timing.hitT) / CONFIG.hitWindowS));
  const angle = CONFIG.angleMid - offset * CONFIG.angleSwing;
  const rad = (angle * Math.PI) / 180;
  const hangS = (2 * speed * Math.sin(rad)) / CONFIG.gravity;
  const apex = (speed * Math.sin(rad)) ** 2 / (2 * CONFIG.gravity);
  const base = speed * Math.cos(rad) * hangS * CONFIG.dragFactor;
  return { speed, angle, hangS, apex, distance: Math.max(1, base + wind * hangS * 0.5) };
}

/** How cleanly the danda met the gilli: 1 at the perfect instant, 0 outside the window. */
export function swingQuality(swingT: number, hitT: number): number {
  return Math.max(0, 1 - Math.abs(swingT - hitT) / CONFIG.hitWindowS);
}

/** Position along the flight at `t` seconds: forward distance and height. */
export function flightAt(flight: Flight, t: number): { x: number; y: number } {
  const p = Math.min(1, Math.max(0, t / flight.hangS));
  return { x: flight.distance * p, y: 4 * flight.apex * p * (1 - p) };
}
