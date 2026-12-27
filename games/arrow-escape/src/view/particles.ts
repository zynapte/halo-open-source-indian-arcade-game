import { motionReduced } from '@halo/game-utils';
import { PALETTE, TIMING } from '../config';
import { DIR_DELTA, getHeadCell } from '../logic/grid';
import type { ArrowEntity, Direction } from '../logic/types';
import type { BoardLayout } from './layout';
import type { EscapingArrowAnim, WiggleAnim } from './renderer';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  rotX: number;
  vrotX: number;
  kind: 'spark' | 'confetti';
}

const CONFETTI_COLORS: readonly string[] = [
  PALETTE.accent,
  PALETTE.success,
  PALETTE.warning,
  '#A78BFA',
  '#FB7185',
  '#38BDF8',
];

export function spawnArrowExitSparks(
  particles: Particle[],
  arrow: ArrowEntity,
  board: BoardLayout | null,
): void {
  if (motionReduced()) return;
  if (!board) return;
  const head = getHeadCell(arrow);
  if (!head) return;
  const ox = board.boardX + board.padding + (head.c + 0.5) * board.cellSize;
  const oy = board.boardY + board.padding + (head.r + 0.5) * board.cellSize;
  const tone = PALETTE.arrowTones[arrow.colorIndex % PALETTE.arrowTones.length];
  spawnExitSparks(particles, { x: ox, y: oy }, arrow.dir, tone?.fill ?? PALETTE.accent);
}

export function spawnExitSparks(
  particles: Particle[],
  origin: { readonly x: number; readonly y: number },
  dir: Direction,
  color: string,
): void {
  if (motionReduced()) return;
  const d = DIR_DELTA[dir];
  for (let i = 0; i < 12; i += 1) {
    const spread = (Math.random() - 0.5) * 160;
    const speed = 140 + Math.random() * 220;
    particles.push({
      x: origin.x,
      y: origin.y,
      vx: d.c * speed + (d.c === 0 ? spread : (Math.random() - 0.5) * 40),
      vy: d.r * speed + (d.r === 0 ? spread : (Math.random() - 0.5) * 40),
      size: 2.2 + Math.random() * 3.2,
      color,
      life: 0,
      maxLife: 0.35 + Math.random() * 0.22,
      rot: 0,
      vrot: 0,
      rotX: 0,
      vrotX: 0,
      kind: 'spark',
    });
  }
}

/** A short-lived spark shed behind a flying arrow head. */
export function spawnTrailSpark(
  particles: Particle[],
  at: { x: number; y: number },
  color: string,
): void {
  if (motionReduced()) return;
  particles.push({
    x: at.x + (Math.random() - 0.5) * 6,
    y: at.y + (Math.random() - 0.5) * 6,
    vx: (Math.random() - 0.5) * 50,
    vy: (Math.random() - 0.5) * 50,
    size: 1.6 + Math.random() * 2.2,
    color,
    life: 0,
    maxLife: 0.25 + Math.random() * 0.2,
    rot: 0,
    vrot: 0,
    rotX: 0,
    vrotX: 0,
    kind: 'spark',
  });
}

export function spawnConfettiBurst(particles: Particle[], board: BoardLayout): void {
  if (motionReduced()) return;
  const cx = board.boardX + board.boardW / 2;
  const cy = board.boardY + board.boardH / 2;
  for (let i = 0; i < 48; i += 1) {
    const angle = (Math.PI * 2 * i) / 48 + (Math.random() - 0.5) * 0.25;
    const speed = 120 + Math.random() * 260;
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? PALETTE.accent;
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 70,
      size: 6 + Math.random() * 5,
      color,
      life: 0,
      maxLife: 0.85 + Math.random() * 0.5,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 8,
      rotX: Math.random() * Math.PI,
      vrotX: 6 + Math.random() * 10,
      kind: 'confetti',
    });
  }
}

export function updateParticles(particles: Particle[], dtSec: number): void {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    if (!p) continue;
    p.life += dtSec;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dtSec;
    p.y += p.vy * dtSec;
    if (p.kind === 'confetti') {
      p.vy += 340 * dtSec;
      p.vx *= 0.985;
      p.rot += p.vrot * dtSec;
      p.rotX += p.vrotX * dtSec;
    }
  }
}

export function tickSceneAnimations(params: {
  readonly escaping: EscapingArrowAnim[];
  readonly wiggle: WiggleAnim | null;
  readonly particles: Particle[];
  readonly dtSec: number;
}): WiggleAnim | null {
  for (let i = params.escaping.length - 1; i >= 0; i -= 1) {
    const item = params.escaping[i];
    if (!item) continue;
    item.progress += params.dtSec / TIMING.escapeDurationSec;
    if (item.progress >= 1) params.escaping.splice(i, 1);
  }
  updateParticles(params.particles, params.dtSec);
  if (!params.wiggle) return null;
  params.wiggle.progress += params.dtSec / TIMING.wiggleDurationSec;
  return params.wiggle.progress >= 1 ? null : params.wiggle;
}

export function drawParticles(g: CanvasRenderingContext2D, particles: readonly Particle[]): void {
  for (const p of particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    g.save();
    g.globalAlpha = alpha;
    g.translate(p.x, p.y);
    if (p.kind === 'confetti') {
      g.rotate(p.rot);
      // 3D tumble flip along X axis
      const flipScale = Math.cos(p.rotX);
      g.scale(1, flipScale);
      g.fillStyle = p.color;
      g.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
    } else {
      g.fillStyle = p.color;
      g.globalAlpha = alpha * 0.3;
      g.beginPath();
      g.arc(0, 0, p.size * 1.9, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = alpha;
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(0, 0, p.size, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
}
