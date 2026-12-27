import { CONFIG, LIQUID_COLORS } from '../config';
import type { ColorId } from '../logic/types';

type Ctx = CanvasRenderingContext2D;

export interface Layer {
  colorId: ColorId;
  amount: number;
}

export interface TubeSize {
  w: number;
  h: number;
}

export interface LiquidOpts {
  layers: readonly Layer[];
  tilt: number; // signed radians, positive = clockwise
  time: number;
  wobble: number; // 0..1 slosh energy
}

export const INSET = CONFIG.tubeWallWidth / 2 + 1;
export const mouthRy = (w: number): number => w * 0.12;
export const segHeight = (h: number): number => (h - 10) / CONFIG.tubeCapacity;
const palette = (id: ColorId) => LIQUID_COLORS[id] ?? LIQUID_COLORS[0]!;

export function bodyPath(g: Ctx, size: TubeSize, inset: number): void {
  const { w, h } = size;
  const x0 = inset;
  const x1 = w - inset;
  const r = (x1 - x0) / 2;
  g.beginPath();
  g.moveTo(x0, 0);
  g.lineTo(x0, h - inset - r);
  g.arc(w / 2, h - inset - r, r, Math.PI, 0, true);
  g.lineTo(x1, 0);
  g.closePath();
}

interface Frame {
  rx: number;
  ry: number;
  big: number;
}

/** Region below a liquid surface whose front edge dips like a cylinder cross-section. */
function layerPath(g: Ctx, frame: Frame, top: number): void {
  g.beginPath();
  g.ellipse(0, top, frame.rx, frame.ry, 0, 0, Math.PI, false);
  g.lineTo(-frame.rx, top + frame.big);
  g.lineTo(frame.rx, top + frame.big);
  g.closePath();
}

function paintLayers(g: Ctx, layers: readonly Layer[], frame: Frame, thicknessK: number): void {
  let depth = 0;
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i]!;
    const p = palette(layer.colorId);
    const thickness = layer.amount * thicknessK;
    const grad = g.createLinearGradient(0, depth, 0, depth + Math.max(thickness, 1));
    grad.addColorStop(0, p.fill);
    grad.addColorStop(1, p.shadow);
    layerPath(g, frame, depth);
    g.fillStyle = grad;
    g.fill();
    depth += thickness;
  }
}

function fillCylinderShade(g: Ctx, w: number): void {
  const shade = g.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.5)');
  shade.addColorStop(0.16, 'rgba(0,0,0,0.06)');
  shade.addColorStop(0.3, 'rgba(255,255,255,0.22)');
  shade.addColorStop(0.45, 'rgba(255,255,255,0)');
  shade.addColorStop(0.78, 'rgba(0,0,0,0.12)');
  shade.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = shade;
  g.fill();
}

function paintSurface(g: Ctx, frame: Frame, colorId: ColorId): void {
  g.beginPath();
  g.ellipse(0, 0, frame.rx, frame.ry, 0, 0, Math.PI * 2);
  g.globalAlpha = 0.75;
  g.fillStyle = palette(colorId).highlight;
  g.fill();
  g.globalAlpha = 0.55;
  g.lineWidth = 1.2;
  g.strokeStyle = '#FFFFFF';
  g.stroke();
}

export function drawLiquid(g: Ctx, size: TubeSize, opts: LiquidOpts): void {
  const { w, h } = size;
  const active = opts.layers.filter((l) => l.amount > 0.001);
  const total = active.reduce((s, l) => s + l.amount, 0);
  if (total <= 0.001) return;

  const segH = segHeight(h);
  const cos = Math.cos(opts.tilt);
  const frame: Frame = {
    rx: Math.min(w, (w - INSET * 2) / 2 / Math.max(0.35, cos)),
    ry: mouthRy(w) * (1 + 0.3 * opts.wobble * Math.sin(opts.time * 17)),
    big: h * 2.5,
  };
  const enter = (): void => {
    g.translate(w / 2, h - total * segH);
    g.rotate(-opts.tilt + opts.wobble * Math.sin(opts.time * 12) * 0.09);
  };

  g.save();
  bodyPath(g, size, INSET);
  g.clip();

  g.save();
  enter();
  paintLayers(g, active, frame, segH * cos);
  layerPath(g, frame, 0); // union of the liquid, reused by the shading fill
  g.restore();
  fillCylinderShade(g, w);

  g.save();
  enter();
  paintSurface(g, frame, active[active.length - 1]!.colorId);
  g.restore();
  g.restore();
}
