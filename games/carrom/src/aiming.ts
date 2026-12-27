import { CONFIG } from './config';
import type { Vec } from './logic/frame';

/** Clamp a drag (board units) to the longest pull the striker allows. */
export function clampPull(v: Vec): Vec {
  const len = Math.hypot(v.x, v.y);
  if (len <= CONFIG.maxPull) return v;
  const k = CONFIG.maxPull / len;
  return { x: v.x * k, y: v.y * k };
}

/** The pull that shows a bot's planned launch velocity the same way a human drag would. */
export function pullForVelocity(vx: number, vy: number): Vec {
  const speed = Math.hypot(vx, vy) || 1;
  const len = (speed / CONFIG.maxSpeed) * CONFIG.maxPull;
  return { x: (-vx / speed) * len, y: (-vy / speed) * len };
}
