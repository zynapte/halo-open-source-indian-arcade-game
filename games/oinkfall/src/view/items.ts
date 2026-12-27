import { CONFIG } from '../config';
import type { Item } from '../logic/types';
import { sx, sy, type Frame } from './frame';

type Ctx = CanvasRenderingContext2D;

function drawCoin(g: Ctx, f: Frame, item: Item, color: string): void {
  const cx = sx(f, item.x);
  const cy = sy(f, item.y);
  const r = CONFIG.itemRadius * f.k;
  g.fillStyle = color;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255, 255, 255, 0.35)';
  g.beginPath();
  g.arc(cx - r * 0.25, cy - r * 0.3, r * 0.55, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  g.lineWidth = Math.max(1, r * 0.18);
  g.beginPath();
  g.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
  g.stroke();
}

function drawHammer(g: Ctx, f: Frame, item: Item, time: number): void {
  const cx = sx(f, item.x);
  const cy = sy(f, item.y);
  const r = CONFIG.itemRadius * f.k;
  g.save();
  g.translate(cx, cy);
  g.rotate(Math.sin(time / 180 + item.id) * 0.5);
  g.fillStyle = '#C9955A';
  g.fillRect(-r * 0.16, -r * 0.2, r * 0.32, r * 1.5);
  g.fillStyle = CONFIG.colors.hammer;
  g.fillRect(-r * 0.95, -r * 1.05, r * 1.9, r * 0.95);
  g.fillStyle = 'rgba(255, 255, 255, 0.3)';
  g.fillRect(-r * 0.95, -r * 1.05, r * 1.9, r * 0.25);
  g.restore();
}

/** Coins are round and shiny; hammers swing as they fall so they never read as coins. */
export function drawItem(g: Ctx, f: Frame, item: Item, time: number): void {
  if (item.kind === 'hammer') drawHammer(g, f, item, time);
  else drawCoin(g, f, item, CONFIG.colors[item.kind]);
}
