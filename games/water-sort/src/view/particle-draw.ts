type Ctx = CanvasRenderingContext2D;

export type Kind = 'drop' | 'bubble' | 'ripple' | 'confetti' | 'ring';

export interface Particle {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  rot: number;
  spin: number;
}

const DRAWERS: Record<Kind, (g: Ctx, p: Particle, t: number) => void> = {
  drop(g, p, t) {
    g.globalAlpha = Math.min(1, t * 2.2);
    g.fillStyle = p.color;
    g.beginPath();
    g.ellipse(p.x, p.y, p.size * 0.8, p.size * 1.15, 0, 0, Math.PI * 2);
    g.fill();
  },
  bubble(g, p) {
    g.globalAlpha = 0.7;
    g.strokeStyle = p.color;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fill();
  },
  ripple(g, p, t) {
    const k = 1 - t;
    g.globalAlpha = t * 0.8;
    g.strokeStyle = p.color;
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(p.x, p.y, p.size * (0.4 + k * 0.9), p.size * 0.12 * (0.6 + k), 0, 0, Math.PI * 2);
    g.stroke();
  },
  ring(g, p, t) {
    g.globalAlpha = t;
    g.strokeStyle = p.color;
    g.lineWidth = 3 * t + 0.5;
    g.beginPath();
    g.arc(p.x, p.y, p.size + (1 - t) * 46, 0, Math.PI * 2);
    g.stroke();
  },
  confetti(g, p, t) {
    g.globalAlpha = Math.min(1, t * 2);
    g.fillStyle = p.color;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.scale(1, Math.cos(p.rot * 1.7));
    g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    g.restore();
  },
};

export function drawParticle(g: Ctx, p: Particle): void {
  DRAWERS[p.kind](g, p, Math.max(0, p.life / p.maxLife));
}
