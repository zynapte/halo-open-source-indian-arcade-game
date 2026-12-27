import { motionReduced } from '@halo/game-utils';
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];

  burst(x: number, y: number, color: string, opts: { count?: number; speed?: number } = {}): void {
    if (motionReduced()) return;
    const count = opts.count ?? 12;
    const speed = opts.speed ?? 120;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.5 + Math.random() * 0.8);
      const life = 350 + Math.random() * 250;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color,
        size: 2.5 + Math.random() * 2.5,
        alpha: 1,
        life,
        maxLife: life,
      });
    }
  }

  ring(x: number, y: number, color: string, maxRadius = 60): void {
    this.shockwaves.push({
      x,
      y,
      radius: 4,
      maxRadius,
      color,
      alpha: 1,
      life: 400,
      maxLife: 400,
    });
  }

  update(dtMs: number): void {
    const nextParticles: Particle[] = [];
    const dt = dtMs / 1000;

    for (const p of this.particles) {
      p.life -= dtMs;
      if (p.life > 0) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 80 * dt; // slight gravity
        p.alpha = Math.max(0, p.life / p.maxLife);
        nextParticles.push(p);
      }
    }
    this.particles = nextParticles;

    const nextShockwaves: Shockwave[] = [];
    for (const s of this.shockwaves) {
      s.life -= dtMs;
      if (s.life > 0) {
        const progress = 1 - s.life / s.maxLife;
        s.radius = 4 + progress * (s.maxRadius - 4);
        s.alpha = (1 - progress) * 0.8;
        nextShockwaves.push(s);
      }
    }
    this.shockwaves = nextShockwaves;
  }

  draw(g: CanvasRenderingContext2D): void {
    g.save();
    for (const s of this.shockwaves) {
      g.beginPath();
      g.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      g.strokeStyle = s.color;
      g.globalAlpha = s.alpha;
      g.lineWidth = 2.5;
      g.stroke();
    }

    for (const p of this.particles) {
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fillStyle = p.color;
      g.globalAlpha = p.alpha;
      g.fill();
    }
    g.restore();
  }

  clear(): void {
    this.particles = [];
    this.shockwaves = [];
  }
}
