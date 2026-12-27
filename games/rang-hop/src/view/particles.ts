import { motionReduced } from '@halo/game-utils';
import { COLORS } from '../config';
import type { ColorIndex } from '../logic/types';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
}

export class ParticleSystem {
  private particles: Particle[] = [];

  update(dtFactor: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.x += p.vx * dtFactor;
      p.y += p.vy * dtFactor;
      p.alpha -= p.decay * dtFactor;
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      g.save();
      g.globalAlpha = Math.max(0, p.alpha);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }

  spawnTrail(x: number, y: number, colorIdx: ColorIndex): void {
    if (motionReduced()) return;
    this.particles.push({
      x: x + (Math.random() - 0.5) * 4,
      y: y + (Math.random() - 0.5) * 4,
      vx: (Math.random() - 0.5) * 0.8,
      vy: Math.random() * 1.2 + 0.4,
      color: COLORS[colorIdx],
      size: Math.random() * 3 + 2,
      alpha: 0.65,
      decay: 0.04,
    });
  }

  spawnStarBurst(x: number, y: number): void {
    if (motionReduced()) return;
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20;
      const speed = Math.random() * 3 + 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: '#FDE047',
        size: Math.random() * 3.5 + 2,
        alpha: 1,
        decay: 0.035,
      });
    }
  }

  spawnColorSwitchBurst(x: number, y: number): void {
    if (motionReduced()) return;
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1.5;
      const color = COLORS[i % COLORS.length]!;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: Math.random() * 4 + 2,
        alpha: 1,
        decay: 0.03,
      });
    }
  }

  spawnShatter(x: number, y: number, colorIdx: ColorIndex): void {
    if (motionReduced()) return;
    const color = COLORS[colorIdx];
    for (let i = 0; i < 35; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: Math.random() * 5 + 2,
        alpha: 1,
        decay: 0.025,
      });
    }
  }

  clear(): void {
    this.particles = [];
  }
}
