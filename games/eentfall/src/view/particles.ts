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

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  particles: Particle[] = [];
  texts: FloatingText[] = [];

  burstRow(y: number, startX: number, endX: number, color = '#06B6D4'): void {
    if (motionReduced()) return;
    const count = 30;
    for (let i = 0; i < count; i++) {
      const px = startX + Math.random() * (endX - startX);
      this.particles.push({
        x: px,
        y: y + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 150,
        vy: (Math.random() - 0.5) * 80,
        color,
        size: 2 + Math.random() * 3,
        alpha: 1,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.3,
      });
    }
  }

  hardDropImpact(x: number, y: number, color: string): void {
    if (motionReduced()) return;
    for (let i = 0; i < 16; i++) {
      const angle = Math.PI + (Math.random() - 0.5) * Math.PI;
      const speed = 40 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 2 + Math.random() * 2.5,
        alpha: 1,
        life: 0,
        maxLife: 0.35,
      });
    }
  }

  addText(x: number, y: number, text: string, color = '#FACC15'): void {
    this.texts.push({
      x,
      y,
      text,
      color,
      alpha: 1,
      life: 0,
      maxLife: 0.8,
    });
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      if (!t) continue;
      t.life += dt;
      if (t.life >= t.maxLife) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y -= 30 * dt;
      t.alpha = Math.max(0, 1 - t.life / t.maxLife);
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = 'bold 16px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      ctx.globalAlpha = t.alpha;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
