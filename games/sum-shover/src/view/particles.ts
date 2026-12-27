import { motionReduced } from '@halo/game-utils';
import { GAME_COLORS } from '../config';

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
  shape: 'spark' | 'confetti';
  rotation: number;
  vr: number;
}

export interface FloatingBanner {
  text: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  particles: Particle[] = [];
  banners: FloatingBanner[] = [];

  clear(): void {
    this.particles = [];
    this.banners = [];
  }

  spawnEquationBurst(cx: number, cy: number, text: string): void {
    if (motionReduced()) return;
    const palette = [
      GAME_COLORS.goldSpark,
      GAME_COLORS.digitTop,
      GAME_COLORS.opTop,
      GAME_COLORS.goalChest,
      '#FFFFFF',
    ];
    for (let i = 0; i < 24; i += 1) {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.35;
      const speed = 70 + Math.random() * 140;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: 3 + Math.random() * 4,
        color: palette[i % palette.length] ?? '#FFFFFF',
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
        shape: i % 3 === 0 ? 'confetti' : 'spark',
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 9,
      });
    }
    this.banners.push({ text, x: cx, y: cy - 10, life: 0, maxLife: 1.05 });
  }

  /** Big centred message that floats up and fades, e.g. when a room is cleared. */
  announce(text: string, at: { x: number; y: number }): void {
    this.banners.push({ text, x: at.x, y: at.y, life: 0, maxLife: 1.3 });
  }

  update(dtSec: number): void {
    for (const p of this.particles) {
      p.life += dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vy += 260 * dtSec;
      p.rotation += p.vr * dtSec;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);

    for (const b of this.banners) {
      b.life += dtSec;
      b.y -= 28 * dtSec;
    }
    this.banners = this.banners.filter((b) => b.life < b.maxLife);
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      if (p.shape === 'confetti') {
        ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    this.renderBanners(ctx);
  }

  private renderBanners(ctx: CanvasRenderingContext2D): void {
    for (const b of this.banners) {
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 22px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(b.text, b.x + 1, b.y + 2);
      ctx.fillStyle = GAME_COLORS.goldSpark;
      ctx.fillText(b.text, b.x, b.y);
      ctx.restore();
    }
  }
}
