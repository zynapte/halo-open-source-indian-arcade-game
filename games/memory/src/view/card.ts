import { roundRect, type Rect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { drawSymbol } from './symbols';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export interface CardLook {
  symbol: number;
  /** 0 = face down, 1 = face up; in between the card is mid-flip. */
  flip: number;
  /** Sideways shake in px (mismatch). */
  shake: number;
  /** 0..1 gold glow for matched cards. */
  glow: number;
  /** Seconds, for subtle idle shimmer on card backs. */
  time: number;
}

function drawBack(g: Ctx, w: number, h: number, time: number): void {
  const body = g.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, CONFIG.colors.cardBack);
  body.addColorStop(1, CONFIG.colors.cardBackDark);
  roundRect(g, { x: -w / 2, y: -h / 2, w, h }, w * 0.14);
  g.fillStyle = body;
  g.fill();
  g.strokeStyle = CONFIG.colors.gold;
  g.globalAlpha = 0.7;
  g.lineWidth = 2;
  roundRect(g, { x: -w / 2 + 7, y: -h / 2 + 7, w: w - 14, h: h - 14 }, w * 0.1);
  g.stroke();
  for (const r of [0.2, 0.32]) {
    g.beginPath();
    g.arc(0, 0, w * r, 0, TAU);
    g.stroke();
  }
  g.globalAlpha = 0.5 + 0.3 * Math.sin(time * 2);
  g.fillStyle = CONFIG.colors.gold;
  g.beginPath();
  g.arc(0, 0, w * 0.06, 0, TAU);
  g.fill();
  g.globalAlpha = 1;
}

function drawFace(g: Ctx, w: number, h: number, symbol: number): void {
  const body = g.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#FFFFFF');
  body.addColorStop(1, '#EFE6CF');
  roundRect(g, { x: -w / 2, y: -h / 2, w, h }, w * 0.14);
  g.fillStyle = body;
  g.fill();
  drawSymbol(g, symbol, Math.min(w, h) * 0.32);
}

/** One card as a 3D flip: it narrows to an edge at the halfway point, then opens on the other side. */
export function drawCard(g: Ctx, rect: Rect, look: CardLook): void {
  const turn = Math.cos(look.flip * Math.PI);
  const squeeze = Math.max(0.02, Math.abs(turn));
  const lift = Math.sin(look.flip * Math.PI) * rect.h * 0.06;
  g.save();
  g.translate(rect.x + rect.w / 2 + look.shake, rect.y + rect.h / 2 - lift);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath();
  g.ellipse(0, rect.h * 0.5 + lift + 4, rect.w * 0.4 * squeeze, 5, 0, 0, TAU);
  g.fill();
  if (look.glow > 0) {
    g.shadowColor = CONFIG.colors.gold;
    g.shadowBlur = 8 + look.glow * 16;
  }
  g.scale(squeeze, 1 + (1 - squeeze) * 0.04);
  if (turn >= 0) drawBack(g, rect.w, rect.h, look.time);
  else drawFace(g, rect.w, rect.h, look.symbol);
  g.restore();
}
