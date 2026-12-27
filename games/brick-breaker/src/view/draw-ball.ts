import { CONFIG } from '../config';
import type { Ball, Laser, PowerupDrop, PowerupKind } from '../logic/types';

const POWERUP_ICONS: Record<PowerupKind, { label: string; color: string }> = {
  multiball: { label: '3x', color: '#3B82F6' },
  laser: { label: 'L', color: '#EF4444' },
  wide: { label: 'W', color: '#A855F7' },
  fireball: { label: 'F', color: '#F97316' },
  shield: { label: 'S', color: '#10B981' },
  slow: { label: 'SL', color: '#06B6D4' },
  life: { label: '+1', color: '#EC4899' },
};

export function drawBalls(g: CanvasRenderingContext2D, balls: Ball[]): void {
  g.save();
  for (const b of balls) {
    g.shadowColor = b.fireball ? CONFIG.colors.fireball : CONFIG.colors.ballGlow;
    g.shadowBlur = b.fireball ? 16 : 8;

    g.fillStyle = b.fireball ? '#FBBF24' : CONFIG.colors.ball;
    g.beginPath();
    g.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    g.fill();

    // Hot center
    g.shadowBlur = 0;
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(b.x - 1.5, b.y - 1.5, b.radius * 0.45, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function drawLasers(g: CanvasRenderingContext2D, lasers: Laser[]): void {
  g.save();
  g.fillStyle = CONFIG.colors.laser;
  g.shadowColor = CONFIG.colors.laser;
  g.shadowBlur = 6;
  for (const l of lasers) {
    g.fillRect(l.x - 2, l.y, 4, 12);
  }
  g.restore();
}

export function drawPowerupDrops(g: CanvasRenderingContext2D, drops: PowerupDrop[]): void {
  g.save();
  for (const d of drops) {
    const spec = POWERUP_ICONS[d.kind];
    const r = CONFIG.powerup.radius;

    g.shadowColor = spec.color;
    g.shadowBlur = 10;
    g.fillStyle = spec.color;
    g.beginPath();
    g.arc(d.x, d.y, r, 0, Math.PI * 2);
    g.fill();

    g.shadowBlur = 0;
    g.fillStyle = '#FFFFFF';
    g.font = 'bold 11px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(spec.label, d.x, d.y);
  }
  g.restore();
}
