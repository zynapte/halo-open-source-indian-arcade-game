import { motionReduced } from '@halo/game-utils';
import type { Point } from '@halo/game-utils';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  private particles: Particle[] = [];

  burst(
    origin: Point,
    count = 28,
    colors: string[] = ['#00F0FF', '#FF2A85', '#FFD700', '#FFFFFF'],
  ): void {
    if (motionReduced()) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 1.5 + Math.random() * 4.5;
      const life = 400 + Math.random() * 450;
      this.particles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)]!,
        alpha: 1,
        life,
        maxLife: life,
      });
    }
  }

  update(dtMs: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life -= dtMs;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08; // gravity
      p.vx *= 0.98; // air resistance
      p.alpha = Math.max(0, p.life / p.maxLife);
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    if (this.particles.length === 0) return;
    g.save();
    for (const p of this.particles) {
      g.globalAlpha = p.alpha;
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  clear(): void {
    this.particles.length = 0;
  }
}
