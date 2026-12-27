import { arena, CONFIG } from '../config';

export interface Marble {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'target' | 'shooter';
}

export const speedOf = (m: Marble): number => Math.hypot(m.vx, m.vy);

export const isMoving = (marbles: readonly Marble[]): boolean =>
  marbles.some((m) => speedOf(m) > 0);

/** True when a marble's centre is outside the ring: it has been knocked out. */
export function outsideRing(m: Marble): boolean {
  const { ring } = CONFIG;
  return Math.hypot(m.x - ring.x, m.y - ring.y) > ring.radius;
}

/** A bump worth showing: where it happened and how hard (0..1). */
export interface Hit {
  x: number;
  y: number;
  strength: number;
  wall: boolean;
}

const MIN_HIT_SPEED = 14;

function wallHit(m: Marble, hits: Hit[] | undefined, speed: number): void {
  if (hits && speed > MIN_HIT_SPEED) {
    hits.push({ x: m.x, y: m.y, strength: Math.min(1, speed / CONFIG.maxSpeed), wall: true });
  }
}

function bounceWalls(m: Marble, hits?: Hit[]): void {
  const r = CONFIG.marbleRadius;
  const e = CONFIG.wallRestitution;
  const speed = speedOf(m);
  if (m.x < r) {
    wallHit(m, hits, speed);
    m.x = r;
    m.vx = Math.abs(m.vx) * e;
  }
  if (m.x > CONFIG.width - r) {
    wallHit(m, hits, speed);
    m.x = CONFIG.width - r;
    m.vx = -Math.abs(m.vx) * e;
  }
  if (m.y < r) {
    wallHit(m, hits, speed);
    m.y = r;
    m.vy = Math.abs(m.vy) * e;
  }
  if (m.y > arena.height - r) {
    wallHit(m, hits, speed);
    m.y = arena.height - r;
    m.vy = -Math.abs(m.vy) * e;
  }
}

/** Elastic collision of two equal marbles, plus pushing them apart so they never overlap. */
function collide(a: Marble, b: Marble, hits?: Hit[]): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const min = CONFIG.marbleRadius * 2;
  const dist = Math.hypot(dx, dy);
  if (dist >= min || dist === 0) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const push = (min - dist) / 2;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (approach <= 0) return;
  if (hits && approach > MIN_HIT_SPEED) {
    const strength = Math.min(1, approach / CONFIG.maxSpeed);
    hits.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength, wall: false });
  }
  const j = ((1 + CONFIG.restitution) * approach) / 2;
  a.vx -= j * nx;
  a.vy -= j * ny;
  b.vx += j * nx;
  b.vy += j * ny;
}

/** Advance every marble by one fixed step (seconds). Mutates the marbles in place. */
export function stepMarbles(marbles: Marble[], dt: number, hits?: Hit[]): void {
  const damp = Math.exp(-CONFIG.friction * dt);
  for (const m of marbles) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.vx *= damp;
    m.vy *= damp;
    if (speedOf(m) < CONFIG.stopSpeed) {
      m.vx = 0;
      m.vy = 0;
    }
    bounceWalls(m, hits);
  }
  for (let i = 0; i < marbles.length; i++) {
    for (let j = i + 1; j < marbles.length; j++)
      collide(marbles[i] as Marble, marbles[j] as Marble, hits);
  }
}

/** Launch velocity for a pull-back vector (from the shooter to the finger): fires the opposite way. */
export function launchVelocity(
  pullX: number,
  pullY: number,
): { vx: number; vy: number; power: number } | null {
  const len = Math.hypot(pullX, pullY);
  if (len < CONFIG.minPull) return null;
  const capped = Math.min(len, CONFIG.maxPull);
  const speed = Math.min(CONFIG.maxSpeed, capped * CONFIG.pullToSpeed);
  return { vx: (-pullX / len) * speed, vy: (-pullY / len) * speed, power: capped / CONFIG.maxPull };
}
