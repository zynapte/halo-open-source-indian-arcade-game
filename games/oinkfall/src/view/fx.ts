import { drawText, motionReduced } from '@halo/game-utils';
import { sx, sy, type Frame } from './frame';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface Pop {
  x: number;
  y: number;
  life: number;
  text: string;
  color: string;
}

const SPARK_MS = 520;
const POP_MS = 800;
const GRAVITY = 140;

/** Sparks and floating "+5" labels. Purely visual: nothing here touches the rules. */
export class Fx {
  private sparks: Spark[] = [];
  private pops: Pop[] = [];

  burst(x: number, y: number, color: string, spec: { count: number; speed: number }): void {
    if (motionReduced()) return;
    const { count, speed } = spec;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const s = speed * (0.5 + ((i * 37) % 10) / 10);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - speed * 0.4,
        life: SPARK_MS,
        color,
      });
    }
  }

  pop(x: number, y: number, text: string, color: string): void {
    this.pops.push({ x, y, life: POP_MS, text, color });
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000;
    for (const s of this.sparks) {
      s.life -= dtMs;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += GRAVITY * dt;
    }
    for (const p of this.pops) {
      p.life -= dtMs;
      p.y -= 14 * dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    this.pops = this.pops.filter((p) => p.life > 0);
  }

  draw(g: CanvasRenderingContext2D, f: Frame): void {
    for (const s of this.sparks) {
      g.globalAlpha = Math.max(0, s.life / SPARK_MS);
      g.fillStyle = s.color;
      g.beginPath();
      g.arc(sx(f, s.x), sy(f, s.y), Math.max(1.5, f.k * 0.55), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    for (const p of this.pops) {
      g.globalAlpha = Math.min(1, p.life / 300);
      drawText(
        g,
        p.text,
        { x: sx(f, p.x), y: sy(f, p.y) },
        { font: '800 18px "Space Grotesk", system-ui', color: p.color, align: 'center' },
      );
    }
    g.globalAlpha = 1;
  }
}
