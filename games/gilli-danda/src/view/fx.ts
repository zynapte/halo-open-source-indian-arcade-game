import { motionReduced } from '@halo/game-utils';
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export class GilliFx {
  private sparks: Spark[] = [];
  private shockwaves: Shockwave[] = [];

  strike(x: number, y: number, perfect: boolean): void {
    if (motionReduced()) return;
    const count = perfect ? 24 : 14;
    const speed = perfect ? 180 : 120;
    const color = perfect ? '#FDE047' : '#F59E0B';

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.6 + Math.random() * 0.7);
      const life = 350 + Math.random() * 200;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color: Math.random() > 0.3 ? color : '#FFFFFF',
        size: 2.5 + Math.random() * 2,
        life,
        maxLife: life,
      });
    }

    this.shockwaves.push({
      x,
      y,
      radius: 4,
      maxRadius: perfect ? 48 : 32,
      color: perfect ? '#FEF08A' : '#FCD34D',
      life: 280,
      maxLife: 280,
    });
  }

  dust(x: number, y: number): void {
    if (motionReduced()) return;
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 40 + Math.random() * 50;
      const life = 400 + Math.random() * 200;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color: '#D4A373',
        size: 3 + Math.random() * 3,
        life,
        maxLife: life,
      });
    }
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000;
    const nextSparks: Spark[] = [];
    for (const p of this.sparks) {
      p.life -= dtMs;
      if (p.life > 0) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        nextSparks.push(p);
      }
    }
    this.sparks = nextSparks;

    const nextShockwaves: Shockwave[] = [];
    for (const s of this.shockwaves) {
      s.life -= dtMs;
      if (s.life > 0) {
        const prog = 1 - s.life / s.maxLife;
        s.radius = 4 + prog * (s.maxRadius - 4);
        nextShockwaves.push(s);
      }
    }
    this.shockwaves = nextShockwaves;
  }

  draw(g: CanvasRenderingContext2D): void {
    g.save();
    for (const s of this.shockwaves) {
      const alpha = s.life / s.maxLife;
      g.beginPath();
      g.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      g.strokeStyle = s.color;
      g.lineWidth = 2.5 * alpha;
      g.globalAlpha = alpha;
      g.stroke();
    }

    for (const p of this.sparks) {
      const alpha = p.life / p.maxLife;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fillStyle = p.color;
      g.globalAlpha = alpha;
      g.fill();
    }
    g.restore();
  }

  clear(): void {
    this.sparks = [];
    this.shockwaves = [];
  }
}
