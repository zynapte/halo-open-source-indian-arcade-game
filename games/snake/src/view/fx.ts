import { motionReduced } from '@halo/game-utils';
const SECOND = 1000;
const TAU = Math.PI * 2;
const SHAKE_DECAY = 7;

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
}

const POPUP_MS = 800;

/** Particles, score popups and screen shake, in screen pixels. */
export class Fx {
  private parts: Particle[] = [];
  private popups: Popup[] = [];
  private shakePx = 0;

  burst(at: { x: number; y: number }, color: string, count: number, speed: number): void {
    if (motionReduced()) return;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.6,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  popup(at: { x: number; y: number }, text: string, color: string): void {
    this.popups.push({ ...at, text, age: 0, color });
  }

  shake(px: number): void {
    if (motionReduced()) return;
    this.shakePx = Math.max(this.shakePx, px);
  }

  offset(): { x: number; y: number } {
    return { x: (Math.random() - 0.5) * this.shakePx, y: (Math.random() - 0.5) * this.shakePx };
  }

  update(dtMs: number): void {
    const dt = dtMs / SECOND;
    this.parts = this.parts.filter((p) => (p.life -= dt) > 0);
    for (const p of this.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.93;
      p.vy *= 0.93;
    }
    this.popups.forEach((p) => (p.age += dtMs));
    this.popups = this.popups.filter((p) => p.age < POPUP_MS);
    this.shakePx = Math.max(0, this.shakePx - SHAKE_DECAY * this.shakePx * dt - 3 * dt);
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
      g.font = '800 18px "Space Grotesk", system-ui, sans-serif';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(9,6,27,0.85)';
      g.strokeText(p.text, p.x, p.y - t * 40);
      g.fillStyle = p.color;
      g.fillText(p.text, p.x, p.y - t * 40);
    }
    g.globalAlpha = 1;
  }
}
