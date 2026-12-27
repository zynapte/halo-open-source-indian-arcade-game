import { roundRect, type Rect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { easeOutBounce } from './ease';
import { bodyPath, mouthRy, type TubeSize } from './liquid';

type Ctx = CanvasRenderingContext2D;

export function drawGlassBack(g: Ctx, size: TubeSize): void {
  const { w } = size;
  bodyPath(g, size, 0.5);
  g.fillStyle = CONFIG.colors.glassBody;
  g.fill();
  g.beginPath();
  g.ellipse(w / 2, 0, w / 2 - 1, mouthRy(w), 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(8, 14, 32, 0.38)';
  g.fill();
}

function drawWall(g: Ctx, size: TubeSize): void {
  const edge = g.createLinearGradient(0, 0, size.w, 0);
  edge.addColorStop(0, 'rgba(255,255,255,0.6)');
  edge.addColorStop(0.2, 'rgba(255,255,255,0.18)');
  edge.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  edge.addColorStop(0.82, 'rgba(255,255,255,0.2)');
  edge.addColorStop(1, 'rgba(255,255,255,0.5)');
  bodyPath(g, size, CONFIG.tubeWallWidth / 2);
  g.lineWidth = CONFIG.tubeWallWidth;
  g.strokeStyle = edge;
  g.stroke();
}

function drawRim(g: Ctx, w: number): void {
  const ry = mouthRy(w);
  g.beginPath();
  g.ellipse(w / 2, 0, w / 2 + 1.5, ry + 0.5, 0, 0, Math.PI * 2);
  g.lineWidth = 2.2;
  g.strokeStyle = 'rgba(255,255,255,0.62)';
  g.stroke();
  g.beginPath();
  g.ellipse(w / 2, 0, w / 2 - 2.5, ry - 1.5, 0, Math.PI * 1.05, Math.PI * 1.6);
  g.lineWidth = 1.4;
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.stroke();
}

function drawSpecular(g: Ctx, size: TubeSize): void {
  const { w, h } = size;
  const ry = mouthRy(w);
  const streakH = h * 0.62;
  const streak = g.createLinearGradient(0, ry + 8, 0, ry + 8 + streakH);
  streak.addColorStop(0, 'rgba(255,255,255,0.7)');
  streak.addColorStop(0.6, 'rgba(255,255,255,0.22)');
  streak.addColorStop(1, 'rgba(255,255,255,0)');
  roundRect(g, { x: w * 0.18, y: ry + 8, w: Math.max(3, w * 0.07), h: streakH }, 2);
  g.fillStyle = streak;
  g.fill();
  roundRect(g, { x: w * 0.8, y: ry + 14, w: 2, h: h * 0.28 }, 1);
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.fill();
  g.beginPath();
  g.ellipse(w / 2, h - w * 0.2, w * 0.26, w * 0.07, 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.fill();
}

export function drawGlassFront(g: Ctx, size: TubeSize): void {
  drawWall(g, size);
  drawRim(g, size.w);
  drawSpecular(g, size);
}

export function drawContactShadow(g: Ctx, bounds: Rect, lift: number): void {
  const l = Math.max(0, Math.min(1.2, lift));
  const rx = bounds.w * (0.68 - 0.14 * l);
  const ry = bounds.w * 0.15 * (1 - 0.3 * l);
  const a = 0.5 * (1 - 0.5 * l);
  g.save();
  g.translate(bounds.x + bounds.w / 2, bounds.y + bounds.h + 2);
  g.scale(1, ry / rx);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  grad.addColorStop(0, `rgba(0,0,0,${a})`);
  grad.addColorStop(0.6, `rgba(0,0,0,${a * 0.45})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(0, 0, rx, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export function drawCork(g: Ctx, w: number, t: number): void {
  const ch = Math.max(12, w * 0.3);
  const cw = w - 4;
  const y = -ch * 0.72 + (1 - easeOutBounce(t)) * -46;
  g.save();
  g.globalAlpha = Math.min(1, t * 5);
  const body = g.createLinearGradient(2, 0, 2 + cw, 0);
  body.addColorStop(0, '#7A5538');
  body.addColorStop(0.3, '#C9986C');
  body.addColorStop(0.6, '#A27B5C');
  body.addColorStop(1, '#6B4630');
  roundRect(g, { x: 2, y, w: cw, h: ch }, 4);
  g.fillStyle = body;
  g.fill();
  g.beginPath();
  g.ellipse(w / 2, y + 1, cw / 2, mouthRy(w) * 0.85, 0, 0, Math.PI * 2);
  g.fillStyle = '#D9AE86';
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(60, 35, 20, 0.55)';
  g.stroke();
  g.restore();
}
