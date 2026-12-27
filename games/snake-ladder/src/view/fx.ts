import { motionReduced } from '@halo/game-utils';
const GRAVITY = 520;
const MS = 1000;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

/** Short-lived dust, sparks and bursts. Purely visual. */
export class Fx {
  private list: Particle[] = [];

  burst(at: { x: number; y: number }, color: string, count: number, power = 90): void {
    if (motionReduced()) return;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = power * (0.4 + Math.random() * 0.6);
      const size = 1.5 + Math.random() * 2;
      this.list.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 30,
        life: 0.55,
        size,
        color,
      });
    }
  }

  /** A single drifting spark, used for trails. */
  spark(at: { x: number; y: number }, color: string): void {
    if (motionReduced()) return;
    const drift = (Math.random() - 0.5) * 30;
    this.list.push({
      x: at.x,
      y: at.y,
      vx: drift,
      vy: -20 - Math.random() * 20,
      life: 0.5,
      size: 2.2,
      color,
    });
  }

  update(dtMs: number): void {
    const dt = dtMs / MS;
    this.list = this.list.filter((p) => (p.life -= dt) > 0);
    for (const p of this.list) {
      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    for (const p of this.list) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}
