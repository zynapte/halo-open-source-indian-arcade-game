import { motionReduced } from '@halo/game-utils';
import type { Rect } from '@halo/game-utils';
import { LIQUID_COLORS } from '../config';

type Ctx = CanvasRenderingContext2D;

import { drawParticle, type Particle } from './particle-draw';

const rand = (a: number, b: number): number => a + Math.random() * (b - a);
const fillOf = (id: number): string => (LIQUID_COLORS[id] ?? LIQUID_COLORS[0]!).fill;
const lightOf = (id: number): string => (LIQUID_COLORS[id] ?? LIQUID_COLORS[0]!).highlight;
const MAX_PARTICLES = 420;

const base = (
  over: Partial<Particle> & Pick<Particle, 'kind' | 'x' | 'y' | 'color'>,
): Particle => ({
  vx: 0,
  vy: 0,
  size: 2,
  life: 1,
  maxLife: 1,
  gravity: 0,
  rot: 0,
  spin: 0,
  ...over,
});

export class ParticleSystem {
  private particles: Particle[] = [];

  private add(p: Particle): void {
    if (motionReduced()) return;
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push(p);
  }

  /** Confetti fountains from both bottom corners plus a centre burst. */
  burstWin(center: { x: number; y: number }, count = 90): void {
    if (motionReduced()) return;
    for (let i = 0; i < count; i++) {
      const side = i % 3;
      const angle =
        side === 0 ? rand(-1.3, -0.5) : side === 1 ? rand(-2.6, -1.8) : rand(0, Math.PI * 2);
      const speed = side === 2 ? rand(80, 320) : rand(420, 760);
      const c = Math.floor(Math.random() * LIQUID_COLORS.length);
      this.add(
        base({
          kind: 'confetti',
          x: side === 0 ? center.x - 150 : side === 1 ? center.x + 150 : center.x,
          y: side === 2 ? center.y : center.y + 260,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: rand(4, 8),
          color: fillOf(c),
          life: rand(1.6, 2.6),
          maxLife: 2.6,
          gravity: 620,
          rot: rand(0, 6),
          spin: rand(-9, 9),
        }),
      );
    }
  }

  /** Droplets thrown up where a stream hits the liquid surface. */
  splash(x: number, y: number, colorId: number, count = 2): void {
    if (motionReduced()) return;
    for (let i = 0; i < count; i++) {
      this.add(
        base({
          kind: 'drop',
          x: x + rand(-4, 4),
          y,
          vx: rand(-60, 60),
          vy: rand(-170, -70),
          size: rand(1.6, 3.2),
          color: Math.random() < 0.4 ? lightOf(colorId) : fillOf(colorId),
          life: rand(0.35, 0.6),
          maxLife: 0.6,
          gravity: 900,
        }),
      );
    }
  }

  /** A drop that falls off the lip of a pouring tube. */
  drip(x: number, y: number, colorId: number): void {
    this.add(
      base({
        kind: 'drop',
        x,
        y,
        vx: rand(-14, 14),
        vy: rand(10, 60),
        size: rand(1.8, 3),
        color: fillOf(colorId),
        life: 0.5,
        maxLife: 0.5,
        gravity: 900,
      }),
    );
  }

  ripple(x: number, y: number, colorId: number, width: number): void {
    this.add(
      base({
        kind: 'ripple',
        x,
        y,
        size: width,
        color: lightOf(colorId),
        life: 0.55,
        maxLife: 0.55,
      }),
    );
  }

  /** Bubble rising inside a tube; dies when it reaches the liquid surface. */
  bubble(bounds: Rect, colorId: number, surfaceY: number): void {
    const bottom = bounds.y + bounds.h - 10;
    if (bottom - surfaceY < 16) return;
    const y = rand(surfaceY + 14, bottom);
    const speed = rand(22, 44);
    this.add(
      base({
        kind: 'bubble',
        x: bounds.x + bounds.w * rand(0.3, 0.7),
        y,
        vx: rand(-4, 4),
        vy: -speed,
        size: rand(1.4, 3),
        color: lightOf(colorId),
        life: Math.max(0.1, (y - surfaceY) / speed),
      }),
    );
  }

  /** Cork-pop burst when a tube is completed. */
  corkPop(x: number, y: number, colorId: number): void {
    this.add(
      base({ kind: 'ring', x, y, size: 10, color: fillOf(colorId), life: 0.5, maxLife: 0.5 }),
    );
    for (let i = 0; i < 16; i++) {
      const a = rand(-Math.PI, 0);
      const s = rand(90, 240);
      this.add(
        base({
          kind: 'confetti',
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          size: rand(2.5, 4.5),
          color: i % 2 ? fillOf(colorId) : lightOf(colorId),
          life: rand(0.7, 1.1),
          maxLife: 1.1,
          gravity: 520,
          rot: rand(0, 6),
          spin: rand(-12, 12),
        }),
      );
    }
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  render(g: Ctx): void {
    g.save();
    for (const p of this.particles) drawParticle(g, p);
    g.restore();
  }

  clear(): void {
    this.particles = [];
  }
}
