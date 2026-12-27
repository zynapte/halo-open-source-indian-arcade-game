import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import type { Defender, Pos, Raider } from './types';

export const dist = (a: Pos, b: Pos): number => Math.hypot(a.x - b.x, a.y - b.y);

const MAX_Y = CONFIG.mid - CONFIG.defenderRadius;
const SHIFT = 0.3;
const LEAD_S = 0.3;
const MARGIN = 8;

/** The defenders on court, spread in an arc across their half; each raid gets its own small jitter. */
export function formation(rng: Rng, raid: number, count: number): Defender[] {
  const own = rng.fork(`raid-${raid}`);
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    const x = 12 + t * (CONFIG.width - 24) + (own.next() - 0.5) * 5;
    const y = 22 + Math.sin(t * Math.PI) * 26 + (own.next() - 0.5) * 6;
    const home = { x, y };
    return { id: i + 1, home, x, y, out: false, grip: 0, mode: 'hold', ms: 0 };
  });
}

function approach(d: Defender, goal: Pos, speed: number): Pos {
  const gap = dist(d, goal);
  if (gap < 0.3) return { x: d.x, y: d.y };
  const k = Math.min(1, speed / gap);
  return {
    x: d.x + (goal.x - d.x) * k,
    y: Math.min(MAX_Y, d.y + (goal.y - d.y) * k),
  };
}

function holdSpot(d: Defender, raider: Raider): Pos {
  const x = d.home.x + (raider.x - CONFIG.width / 2) * SHIFT;
  return { x: Math.min(CONFIG.width - MARGIN, Math.max(MARGIN, x)), y: d.home.y };
}

/** Move one defender and advance his hold / charge / recover cycle. `go` sends him charging. */
export function moveDefender(d: Defender, raider: Raider, go: boolean, dtMs: number): Defender {
  if (d.out) return d;
  const dt = dtMs / 1000;
  if (d.mode === 'charge') {
    const lead = { x: raider.x + raider.vx * LEAD_S, y: raider.y + raider.vy * LEAD_S };
    const at = approach(d, lead, CONFIG.chargeSpeed * dt);
    const ms = d.ms - dtMs;
    return ms > 0 ? { ...d, ...at, ms } : { ...d, ...at, mode: 'recover', ms: CONFIG.recoverMs };
  }
  if (d.mode === 'recover') {
    const at = approach(d, d.home, CONFIG.returnSpeed * dt);
    const ms = d.ms - dtMs;
    return ms > 0 ? { ...d, ...at, ms } : { ...d, ...at, mode: 'hold', ms: 0 };
  }
  if (go) return { ...d, mode: 'charge', ms: CONFIG.chargeMs };
  const at = approach(d, holdSpot(d, raider), CONFIG.holdSpeed * dt);
  return { ...d, ...at, ms: d.ms + dtMs };
}

/** Grip builds while defenders are close (faster when several hold on) and fades when the raider slips away. */
export function updateGrips(defenders: Defender[], raider: Raider, dtMs: number): Defender[] {
  const close = defenders.filter((d) => !d.out && dist(d, raider) <= CONFIG.gripRadius);
  const boost = 1 + (close.length - 1) * CONFIG.chainBoost;
  return defenders.map((d) => {
    if (d.out) return d;
    const grip = close.includes(d)
      ? d.grip + dtMs * boost
      : Math.max(0, d.grip - dtMs * CONFIG.gripDecay);
    return { ...d, grip };
  });
}

/** How many defenders the CPU defence may have charging at once: more as the match goes on. */
export const maxChargers = (raid: number): number => Math.min(3, 1 + Math.floor(raid / 4));

/** The CPU defence's call: the nearest ready defenders charge once the raider is close and inside their half. */
export function cpuCharges(
  defenders: Defender[],
  raider: Raider,
  ctx: { raid: number; touches: number },
): number[] {
  const { raid, touches } = ctx;
  if (raider.y >= CONFIG.mid) return [];
  const busy = defenders.filter((d) => !d.out && d.mode === 'charge').length;
  const room = maxChargers(raid) + (touches > 0 ? 2 : 0) - busy;
  const alert = CONFIG.alertRadius + CONFIG.alertPerRaid * raid;
  return defenders
    .filter((d) => !d.out && d.mode === 'hold' && (touches > 0 || d.ms >= CONFIG.reactionMs))
    .filter((d) => dist(d, raider) <= alert)
    .sort((a, b) => dist(a, raider) - dist(b, raider))
    .slice(0, Math.max(0, room))
    .map((d) => d.id);
}
