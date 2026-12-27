import type { BadgeCardData } from '@halo/game-sdk';
import { canvasToBlob } from './deliver';

const W = 1080;
const H = 1350;
const CX = W / 2;
const MEDAL_Y = 560;
const SIDES = 6;
const SERIF = '"Space Grotesk", sans-serif';
const SANS = 'Inter, sans-serif';

function hexPath(ctx: CanvasRenderingContext2D, radius: number): void {
  ctx.beginPath();
  for (let i = 0; i < SIDES; i += 1) {
    const a = (Math.PI * 2 * i) / SIDES - Math.PI / 2;
    const x = CX + Math.cos(a) * radius;
    const y = MEDAL_Y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function paintBackdrop(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.fillStyle = '#0B0B12';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(CX, MEDAL_Y, 40, CX, MEDAL_Y, 620);
  glow.addColorStop(0, `${color}88`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
}

function paintRays(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.save();
  ctx.translate(CX, MEDAL_Y);
  ctx.fillStyle = `${color}22`;
  const rays = 14;
  for (let i = 0; i < rays; i += 1) {
    ctx.rotate((Math.PI * 2) / rays);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-40, -560);
    ctx.lineTo(40, -560);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function paintMedal(ctx: CanvasRenderingContext2D, card: BadgeCardData): void {
  hexPath(ctx, 300);
  const ring = ctx.createLinearGradient(CX - 300, MEDAL_Y - 300, CX + 300, MEDAL_Y + 300);
  ring.addColorStop(0, '#FFFFFF');
  ring.addColorStop(0.5, card.color);
  ring.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = ring;
  ctx.shadowColor = card.color;
  ctx.shadowBlur = 60;
  ctx.fill();
  ctx.shadowBlur = 0;
  hexPath(ctx, 262);
  ctx.fillStyle = '#12101C';
  ctx.fill();
  hexPath(ctx, 232);
  ctx.strokeStyle = `${card.color}AA`;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = card.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 260px ${SERIF}`;
  ctx.fillText(String(card.level), CX, MEDAL_Y + 10);
}

function paintText(ctx: CanvasRenderingContext2D, card: BadgeCardData): void {
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = card.color;
  ctx.font = `700 40px ${SANS}`;
  ctx.fillText(`${card.rarity.toUpperCase()}  /  ${card.subtitle.toUpperCase()}`, CX, 990);
  ctx.fillStyle = '#F5F5FA';
  ctx.font = `800 96px ${SERIF}`;
  ctx.fillText(card.title, CX, 1090);
  ctx.fillStyle = '#9A9AB0';
  ctx.font = `500 40px ${SANS}`;
  ctx.fillText(card.description, CX, 1160);
  ctx.fillStyle = '#F5F5FA';
  ctx.font = `600 40px ${SANS}`;
  ctx.fillText(card.nickname, CX, 1240);
  ctx.fillStyle = '#7C5CFF';
  ctx.font = `700 44px ${SERIF}`;
  ctx.fillText('NUKKAD ARCADE ARCADE', CX, 1310);
}

/** Render a 1080x1350 share image for an earned badge. */
export async function renderBadgeCard(card: BadgeCardData): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');
  paintBackdrop(ctx, card.color);
  if (card.milestone) paintRays(ctx, card.color);
  paintMedal(ctx, card);
  paintText(ctx, card);
  return canvasToBlob(canvas);
}
