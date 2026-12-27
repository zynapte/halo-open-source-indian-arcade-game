import { CONFIG } from '../config';

export interface CarromPiece {
  id: number;
  kind: 'striker' | 'queen' | 'white' | 'black';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  pocketed: boolean;
  /** 1 on the board, falls to 0 while the piece sinks into its pocket. */
  sinkScale: number;
}

export interface Pocket {
  x: number;
  y: number;
  radius: number;
}

export interface HitEvent {
  x: number;
  y: number;
  strength: number;
  wall: boolean;
}

export interface PocketEvent {
  piece: CarromPiece;
  pocketIndex: number;
}

const MIN_HIT_SPEED = 25;

export const speedOf = (p: CarromPiece): number => Math.hypot(p.vx, p.vy);

export const isBoardMoving = (pieces: readonly CarromPiece[]): boolean =>
  pieces.some((p) => !p.pocketed && speedOf(p) > 0.05);

export function getPockets(): readonly Pocket[] {
  const { pocketOffset: o, pocketRadius: radius, boardSize: size } = CONFIG;
  return [
    { x: o, y: o, radius },
    { x: size - o, y: o, radius },
    { x: o, y: size - o, radius },
    { x: size - o, y: size - o, radius },
  ];
}

/** Launch speed for a drag of `pull` board units (0..maxPull). */
export const speedForPull = (pull: number): number =>
  CONFIG.maxSpeed * Math.min(1, Math.max(0, pull) / CONFIG.maxPull);

/** Total distance a piece launched at `v0` slides before it stops. */
export function travelDistance(v0: number, dt = 1 / 120): number {
  let v = v0;
  let d = 0;
  const damp = Math.exp(-CONFIG.friction * dt);
  while (v > CONFIG.stopSpeed) {
    d += v * dt;
    v = Math.max(0, v * damp - CONFIG.slide * dt);
  }
  return d;
}

/** Launch speed needed to slide `distance` board units (binary search over `travelDistance`). */
export function speedForDistance(distance: number): number {
  let lo = 0;
  let hi = CONFIG.maxSpeed;
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2;
    if (travelDistance(mid) < distance) lo = mid;
    else hi = mid;
  }
  return hi;
}

function isNearCorner(x: number, y: number): boolean {
  const reach = CONFIG.pocketOffset + CONFIG.frameThickness * 0.5;
  const far = CONFIG.boardSize - reach;
  return (x < reach || x > far) && (y < reach || y > far);
}

function bounceAxis(p: CarromPiece, limit: number, axis: 'x' | 'y', hits?: HitEvent[]): void {
  const speed = speedOf(p);
  if (hits && speed > MIN_HIT_SPEED) {
    hits.push({ x: p.x, y: p.y, strength: Math.min(1, speed / CONFIG.maxSpeed), wall: true });
  }
  p[axis] = limit;
  if (axis === 'x') p.vx = -p.vx * CONFIG.wallRestitution;
  else p.vy = -p.vy * CONFIG.wallRestitution;
}

export function bounceBorders(p: CarromPiece, hits?: HitEvent[]): void {
  if (p.pocketed || isNearCorner(p.x, p.y)) return;
  const min = CONFIG.frameThickness + p.radius;
  const max = CONFIG.boardSize - CONFIG.frameThickness - p.radius;
  if (p.x < min) bounceAxis(p, min, 'x', hits);
  else if (p.x > max) bounceAxis(p, max, 'x', hits);
  if (p.y < min) bounceAxis(p, min, 'y', hits);
  else if (p.y > max) bounceAxis(p, max, 'y', hits);
}

export function collideCircles(a: CarromPiece, b: CarromPiece, hits?: HitEvent[]): void {
  if (a.pocketed || b.pocketed) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.radius + b.radius;
  const dist = Math.hypot(dx, dy);
  if (dist >= minDist || dist === 0) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const push = minDist - dist;
  const shareA = b.mass / (a.mass + b.mass);
  a.x -= nx * push * shareA;
  a.y -= ny * push * shareA;
  b.x += nx * push * (1 - shareA);
  b.y += ny * push * (1 - shareA);
  const approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (approach <= 0) return;
  if (hits && approach > MIN_HIT_SPEED) {
    const strength = Math.min(1, approach / CONFIG.maxSpeed);
    hits.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength, wall: false });
  }
  const impulse = ((1 + CONFIG.restitution) * approach) / (1 / a.mass + 1 / b.mass);
  a.vx -= (impulse / a.mass) * nx;
  a.vy -= (impulse / a.mass) * ny;
  b.vx += (impulse / b.mass) * nx;
  b.vy += (impulse / b.mass) * ny;
}

export function checkPockets(pieces: CarromPiece[], pockets: readonly Pocket[]): PocketEvent[] {
  const events: PocketEvent[] = [];
  for (const piece of pieces) {
    if (piece.pocketed) continue;
    const idx = pockets.findIndex(
      (k) => Math.hypot(piece.x - k.x, piece.y - k.y) < k.radius + piece.radius * 0.3,
    );
    const pocket = pockets[idx];
    if (!pocket) continue;
    piece.pocketed = true;
    piece.vx = 0;
    piece.vy = 0;
    piece.x = pocket.x;
    piece.y = pocket.y;
    events.push({ piece, pocketIndex: idx });
  }
  return events;
}

function moveAll(pieces: CarromPiece[], dt: number, hits: HitEvent[]): void {
  const damp = Math.exp(-CONFIG.friction * dt);
  for (const p of pieces) {
    if (p.pocketed) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const v = speedOf(p);
    const next = v < CONFIG.stopSpeed ? 0 : Math.max(0, v * damp - CONFIG.slide * dt);
    const k = v > 0 ? next / v : 0;
    p.vx *= k;
    p.vy *= k;
    bounceBorders(p, hits);
  }
}

function collideAll(pieces: CarromPiece[], hits: HitEvent[]): void {
  for (let i = 0; i < pieces.length; i += 1) {
    for (let j = i + 1; j < pieces.length; j += 1) {
      const a = pieces[i];
      const b = pieces[j];
      if (a && b) collideCircles(a, b, hits);
    }
  }
}

/** One frame of physics, split into small sub-steps so fast pieces can't skip through each other. */
export function stepSimulation(
  pieces: CarromPiece[],
  dt: number,
  pockets: readonly Pocket[],
): { hits: HitEvent[]; pockets: PocketEvent[] } {
  const fastest = pieces.reduce((m, p) => (p.pocketed ? m : Math.max(m, speedOf(p))), 0);
  const steps = Math.min(16, Math.max(1, Math.ceil((fastest * dt) / (CONFIG.carromRadius * 0.5))));
  const hits: HitEvent[] = [];
  const events: PocketEvent[] = [];
  for (let i = 0; i < steps; i += 1) {
    moveAll(pieces, dt / steps, hits);
    collideAll(pieces, hits);
    events.push(...checkPockets(pieces, pockets));
  }
  return { hits, pockets: events };
}
