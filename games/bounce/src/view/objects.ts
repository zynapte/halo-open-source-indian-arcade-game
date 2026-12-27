import { roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { platformX } from '../logic/game';
import type { Coin, Hazard, Platform } from '../logic/types';
import { sx, sy, type Frame } from './frame';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function coil(g: Ctx, cx: number, top: number, k: number): void {
  g.strokeStyle = '#E5E7EB';
  g.lineWidth = Math.max(2, k * 0.45);
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx - k * 2.2, top);
  for (let i = 0; i < 5; i += 1)
    g.lineTo(cx + (i % 2 ? -1 : 1) * k * 2.2, top - (i + 1) * k * 0.55);
  g.stroke();
  g.fillStyle = CONFIG.colors.spring;
  roundRect(g, { x: cx - k * 3, y: top - k * 3.4, w: k * 6, h: k * 1.1 }, k * 0.5);
  g.fill();
}

function cracks(g: Ctx, x: number, y: number, w: number): void {
  g.strokeStyle = 'rgba(50,25,8,0.75)';
  g.lineWidth = 1.5;
  g.beginPath();
  for (const t of [0.25, 0.5, 0.75]) {
    g.moveTo(x + w * t, y);
    g.lineTo(x + w * t - 3, y + 3);
    g.lineTo(x + w * t + 3, y + 6);
    g.lineTo(x + w * t - 2, y + 9);
  }
  g.stroke();
}

function chevrons(g: Ctx, cx: number, cy: number, k: number): void {
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 1.6;
  g.beginPath();
  for (const dir of [-1, 1]) {
    g.moveTo(cx + dir * k * 3 - dir * k * 0.8, cy - k * 0.7);
    g.lineTo(cx + dir * k * 3, cy);
    g.lineTo(cx + dir * k * 3 - dir * k * 0.8, cy + k * 0.7);
  }
  g.stroke();
}

export function drawPlatform(g: Ctx, f: Frame, p: Platform, time: number): void {
  if (p.broken) return;
  const w = p.w * f.k;
  const h = CONFIG.platformH * f.k;
  const x = sx(f, platformX(p, time)) - w / 2;
  const y = sy(f, p.y);
  const base = CONFIG.colors[p.kind === 'spring' ? 'normal' : p.kind];
  g.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(g, { x: x + 2, y: y + 3, w, h }, h / 2);
  g.fill();
  const grad = g.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.25, base);
  grad.addColorStop(1, 'rgba(0,0,0,0.45)');
  g.fillStyle = base;
  roundRect(g, { x, y, w, h }, h / 2);
  g.fill();
  g.fillStyle = grad;
  g.globalAlpha = 0.55;
  g.fill();
  g.globalAlpha = 1;
  if (p.kind === 'spring') coil(g, x + w / 2, y, f.k);
  if (p.kind === 'breakable') cracks(g, x, y, w);
  if (p.kind === 'moving') chevrons(g, x + w / 2, y + h / 2, f.k);
}

export function drawCoin(g: Ctx, f: Frame, c: Coin, time: number): void {
  const r = CONFIG.coinRadius * f.k;
  const squeeze = Math.max(0.15, Math.abs(Math.cos(time * 4 + c.id)));
  const x = sx(f, c.x);
  const y = sy(f, c.y) + Math.sin(time * 3 + c.id) * f.k * 0.4;
  const grad = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  grad.addColorStop(0, '#FFF2B0');
  grad.addColorStop(1, '#E8A317');
  g.fillStyle = grad;
  g.strokeStyle = '#B7790F';
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(x, y, r * squeeze, r, 0, 0, TAU);
  g.fill();
  g.stroke();
}

export function drawHazard(g: Ctx, f: Frame, h: Hazard, time: number): void {
  const r = CONFIG.hazardRadius * f.k;
  const x = sx(f, h.baseX + Math.sin(time * h.speed + h.phase) * h.range);
  const y = sy(f, h.y);
  g.save();
  g.translate(x, y);
  g.rotate(time * 1.6);
  g.fillStyle = '#7F1D1D';
  for (let i = 0; i < 8; i += 1) {
    g.rotate(TAU / 8);
    g.beginPath();
    g.moveTo(-r * 0.32, -r * 0.7);
    g.lineTo(0, -r * 1.35);
    g.lineTo(r * 0.32, -r * 0.7);
    g.fill();
  }
  g.restore();
  const body = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  body.addColorStop(0, '#FCA5A5');
  body.addColorStop(1, '#B91C1C');
  g.fillStyle = body;
  g.beginPath();
  g.arc(x, y, r * 0.8, 0, TAU);
  g.fill();
  g.strokeStyle = '#1F0707';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x - r * 0.45, y - r * 0.3);
  g.lineTo(x - r * 0.1, y - r * 0.1);
  g.moveTo(x + r * 0.45, y - r * 0.3);
  g.lineTo(x + r * 0.1, y - r * 0.1);
  g.stroke();
}
