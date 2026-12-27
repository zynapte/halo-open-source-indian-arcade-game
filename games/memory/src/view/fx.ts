import { motionReduced } from '@halo/game-utils';
const SECOND = 1000;
const TAU = Math.PI * 2;
const POPUP_MS = 900;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  age: number;
  color: string;
  size: number;
}

/** Match bursts and floating score text, in screen pixels. */
export class Fx {
  private parts: Particle[] = [];
  private popups: Popup[] = [];

  burst(at: { x: number; y: number }, color: string, count: number): void {
    if (motionReduced()) return;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const v = 80 + Math.random() * 170;
      this.parts.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 60,
        life: 0.7,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  popup(at: { x: number; y: number }, text: string, color: string, size = 20): void {
    this.popups.push({ ...at, text, age: 0, color, size });
  }

  update(dtMs: number): void {
    const dt = dtMs / SECOND;
    this.parts = this.parts.filter((p) => (p.life -= dt) > 0);
    for (const p of this.parts) {
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.popups.forEach((p) => (p.age += dtMs));
    this.popups = this.popups.filter((p) => p.age < POPUP_MS);
  }

  draw(g: CanvasRenderingContext2D): void {
    for (const p of this.parts) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, TAU);
      g.fill();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const p of this.popups) {
      const t = p.age / POPUP_MS;
      g.globalAlpha = 1 - t * t;
      g.font = `800 ${p.size}px "Space Grotesk", system-ui, sans-serif`;
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(9,6,27,0.85)';
      g.strokeText(p.text, p.x, p.y - t * 46);
      g.fillStyle = p.color;
      g.fillText(p.text, p.x, p.y - t * 46);
    }
    g.globalAlpha = 1;
  }
}
