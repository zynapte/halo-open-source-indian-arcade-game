import { motionReduced } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Hit } from '../logic/physics';
import type { Scale } from './draw';

const MS = 1000;
const TAU = Math.PI * 2;
const WAVE_MS = 420;
const SHAKE_DECAY_PER_SEC = 5;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

interface Wave {
  x: number;
  y: number;
  age: number;
  power: number;
}

/** Sparks, dust, ground shockwaves and screen shake. Positions are world units. */
export class Fx {
  private parts: Particle[] = [];
  private waves: Wave[] = [];
  private shake = 0;

  burst(at: { x: number; y: number }, color: string, count: number, power: number): void {
    if (motionReduced()) return;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const v = power * (0.35 + Math.random() * 0.65);
      this.parts.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.5,
        size: 0.35 + Math.random() * 0.45,
        color,
      });
    }
  }

  dust(at: { x: number; y: number }): void {
    const a = Math.random() * TAU;
    this.parts.push({
      x: at.x,
      y: at.y,
      vx: Math.cos(a) * 6,
      vy: Math.sin(a) * 6,
      life: 0.6,
      size: 0.7 + Math.random() * 0.6,
      color: 'rgba(214,190,150,0.5)',
    });
  }

  /** A collision: sparks, a ground ripple and screen shake that grow with strength. */
  hit(h: Hit): void {
    this.burst(
      h,
      h.wall ? '#CFC3A5' : '#FFE9A8',
      4 + Math.round(h.strength * 8),
      25 + h.strength * 60,
    );
    this.waves.push({ x: h.x, y: h.y, age: 0, power: h.strength });
    if (!motionReduced()) this.shake = Math.max(this.shake, h.strength * (h.wall ? 0.5 : 1));
  }

  /** Strongest extra jolt, e.g. when the shooter is released. */
  jolt(amount: number): void {
    if (motionReduced()) return;
    this.shake = Math.max(this.shake, amount);
  }

  update(dtMs: number): void {
    const dt = dtMs / MS;
    this.parts = this.parts.filter((p) => (p.life -= dt) > 0);
    for (const p of this.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    this.waves.forEach((w) => (w.age += dtMs));
    this.waves = this.waves.filter((w) => w.age < WAVE_MS);
    this.shake = Math.max(0, this.shake - SHAKE_DECAY_PER_SEC * dt);
  }

  /** Screen offset in px for the current shake. */
  offset(s: Scale): { x: number; y: number } {
    const a = this.shake * s.k * 0.9;
    return { x: (Math.random() - 0.5) * a, y: (Math.random() - 0.5) * a };
  }

  drawWaves(g: CanvasRenderingContext2D, s: Scale): void {
    for (const w of this.waves) {
      const t = w.age / WAVE_MS;
      g.globalAlpha = (1 - t) * (0.25 + w.power * 0.4);
      g.strokeStyle = CONFIG.colors.ring;
      g.lineWidth = Math.max(1, s.k * 0.4 * (1 - t));
      g.beginPath();
      g.arc(s.x + w.x * s.k, s.y + w.y * s.k, s.k * (2 + t * (4 + w.power * 8)), 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  drawParticles(g: CanvasRenderingContext2D, s: Scale): void {
    for (const p of this.parts) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(s.x + p.x * s.k, s.y + p.y * s.k, p.size * s.k, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}
