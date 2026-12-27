import { CONFIG } from '../config';
import { dist } from './defenders';
import type { Defender, GameState, Input, Pos, Raider } from './types';

const AVOID = 20;
const MIN_LEN = 0.001;
const RECOVER_LURE = 30;
const DODGE = 18;
const STAY = 4;
const BOLD_BELOW = 0.8;
const DANGER = 16;

/** Speed of whoever is raiding: you, or the CPU, which gets quicker with every raid it makes. */
export function raiderSpeed(state: GameState): number {
  return state.role === 'raid'
    ? CONFIG.raiderSpeed
    : CONFIG.cpuSpeed + CONFIG.cpuSpeedPerRaid * Math.floor(state.raid / 2);
}

export function moveRaider(state: GameState, move: Pos | null, dt: number): Raider {
  const { raider } = state;
  const len = move ? Math.hypot(move.x, move.y) : 0;
  const slow =
    (state.held ? CONFIG.heldSpeedFactor : 1) * (raider.staggerMs > 0 ? CONFIG.staggerFactor : 1);
  const speed = raiderSpeed(state) * slow;
  const unit =
    move && len > MIN_LEN
      ? { x: move.x / Math.max(1, len), y: move.y / Math.max(1, len) }
      : { x: 0, y: 0 };
  const r = CONFIG.raiderRadius;
  const x = Math.min(CONFIG.width - r, Math.max(r, raider.x + unit.x * speed * dt));
  const y = Math.min(CONFIG.height - r, Math.max(r, raider.y + unit.y * speed * dt));
  return {
    x,
    y,
    vx: (x - raider.x) / Math.max(dt, MIN_LEN),
    vy: (y - raider.y) / Math.max(dt, MIN_LEN),
    staggerMs: Math.max(0, raider.staggerMs - dt * 1000),
  };
}

/** Defenders the raider's hand reaches right now (only in their half, only when the hand is ready). */
export function inReach(state: GameState): Defender[] {
  if (state.cooldownMs > 0 || state.raider.y >= CONFIG.mid) return [];
  return state.defenders.filter((d) => !d.out && dist(d, state.raider) <= CONFIG.reach);
}

/** Touch every defender in reach: they are out, the raider staggers. */
export function touchAll(state: GameState): GameState {
  const hit = inReach(state);
  if (hit.length === 0) return state;
  const ids = new Set(hit.map((d) => d.id));
  return {
    ...state,
    defenders: state.defenders.map((d) => (ids.has(d.id) ? { ...d, out: true, grip: 0 } : d)),
    touches: state.touches + hit.length,
    cooldownMs: CONFIG.touchCooldownMs,
    raider: { ...state.raider, staggerMs: CONFIG.staggerMs },
  };
}

function isolation(d: Defender, all: Defender[]): number {
  const others = all.filter((o) => o !== d && !o.out);
  return others.length === 0 ? 99 : Math.min(...others.map((o) => dist(o, d)));
}

function prey(state: GameState): Defender | undefined {
  const live = state.defenders.filter((d) => !d.out);
  const rank = (d: Defender): number =>
    isolation(d, live) - dist(d, state.raider) * 0.35 + (d.mode === 'recover' ? RECOVER_LURE : 0);
  return [...live].sort((a, b) => rank(b) - rank(a))[0];
}

function push(from: Raider, others: Defender[]): Pos {
  let x = 0;
  let y = 0;
  for (const d of others.filter((o) => o.mode === 'charge')) {
    const gap = Math.max(1, dist(d, from));
    if (gap > AVOID) continue;
    const w = (AVOID - gap) / AVOID / gap;
    const charging = d.mode === 'charge' ? 1.6 : 1;
    x += (from.x - d.x) * w * charging * 3;
    y += (from.y - d.y) * w * charging * 3;
  }
  return { x, y };
}

function wantsHome(state: GameState): boolean {
  const { plan, touches, chantMs, defenders } = state;
  const chargers = defenders.filter((d) => !d.out && d.mode === 'charge').length;
  return (
    plan.retreating ||
    touches >= plan.goal ||
    chantMs < CONFIG.chantMs * 0.3 ||
    (touches > 0 && chargers >= 2)
  );
}

/** The CPU raider's controls: slip toward the loosest defender, touch, then dodge a path home. */
export function cpuMove(state: GameState): Input {
  const { raider } = state;
  const live = state.defenders.filter((d) => !d.out);
  const home = wantsHome(state) || live.length === 0;
  const danger = live.some((d) => d.mode === 'charge' && dist(d, raider) < DANGER);
  const dodge = { x: raider.x, y: Math.min(raider.y + DODGE, CONFIG.mid - 4) };
  const goal = home ? { x: raider.x, y: CONFIG.mid + 12 } : (prey(state) ?? raider);
  const bold = state.chantMs < CONFIG.chantMs * BOLD_BELOW;
  const aim = danger && !home && !bold ? dodge : goal;
  const gap = Math.max(1, dist(raider, aim));
  const away = push(raider, live);
  const y = (aim.y - raider.y) / gap + away.y;
  const stay = !home && raider.y > CONFIG.mid - STAY;
  return {
    move: { x: (aim.x - raider.x) / gap + away.x, y: stay ? Math.min(y, 0) : y },
    charge: [],
  };
}
