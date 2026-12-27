import { motionReduced } from '@halo/game-utils';
import type { Frame } from './frame';
import { sx, sy } from './frame';

const SECOND = 1000;
const TAU = Math.PI * 2;
const RING_MS = 380;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
  gravity: number;
}

interface Ring {
  x: number;
  y: number;
  age: number;
  color: string;
}

export interface BurstSpec {
  color: string;
  count: number;
  speed: number;
  gravity?: number;
}

/** Dust, coin sparkles, plank shards, death burst and bounce rings. Positions are world units. */
export class Fx {
  private parts: Particle[] = [];
  private rings: Ring[] = [];

  burst(at: { x: number; y: number }, spec: BurstSpec): void {
    if (motionReduced()) return;
    const { color, count, speed, gravity = 60 } = spec;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.7,
        size: 0.4 + Math.random() * 0.6,
        color,
        gravity,
      });
    }
  }

  /** A burst of upward-flung dust and a ring where the ball hit. */
  bounce(at: { x: number; y: number }, color: string): void {
    this.rings.push({ x: at.x, y: at.y, age: 0, color });
    for (let i = 0; i < 7; i += 1) {
      const dir = i % 2 ? 1 : -1;
      this.parts.push({
        x: at.x,
        y: at.y,
        vx: dir * (6 + Math.random() * 18),
        vy: 4 + Math.random() * 10,
        life: 0.5,
        size: 0.5 + Math.random() * 0.5,
        color: 'rgba(255,255,255,0.7)',
        gravity: 30,
      });
    }
  }

  /** One faint dot behind a fast ball. */
  trail(at: { x: number; y: number }): void {
    this.parts.push({
      x: at.x,
      y: at.y,
      vx: 0,
      vy: 0,
      life: 0.3,
      size: 1.1,
      color: 'rgba(255,200,120,0.45)',
      gravity: 0,
    });
  }

  update(dtMs: number): void {
    const dt = dtMs / SECOND;
    this.parts = this.parts.filter((p) => (p.life -= dt) > 0);
    for (const p of this.parts) {
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.rings.forEach((r) => (r.age += dtMs));
    this.rings = this.rings.filter((r) => r.age < RING_MS);
  }

  draw(g: CanvasRenderingContext2D, f: Frame): void {
    for (const r of this.rings) {
      const t = r.age / RING_MS;
      g.globalAlpha = (1 - t) * 0.8;
      g.strokeStyle = r.color;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(sx(f, r.x), sy(f, r.y), f.k * (2 + t * 7), f.k * (0.6 + t * 1.6), 0, 0, TAU);
      g.stroke();
    }
    for (const p of this.parts) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life * 2.2));
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(sx(f, p.x), sy(f, p.y), p.size * f.k * 0.6, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}
