import type { Point } from '@halo/game-utils';
import { PALETTE, type ArrowTone } from '../config';

export interface TubeShaft3DOpts {
  readonly points: readonly Point[];
  readonly shaftW: number;
  readonly tone: ArrowTone;
  readonly elevation: number;
  readonly hintPulse: number;
  readonly ox?: number;
  readonly oy?: number;
}

export interface ArrowHead3DOpts {
  readonly tip: Point;
  readonly angle: number;
  readonly cellSize: number;
  readonly tone: ArrowTone;
  readonly elevation: number;
}

function tracePath(g: CanvasRenderingContext2D, pts: readonly Point[], ox = 0, oy = 0): void {
  const first = pts[0];
  if (!first) return;
  g.beginPath();
  g.moveTo(first.x + ox, first.y + oy);
  for (let i = 1; i < pts.length; i += 1) {
    const p = pts[i];
    if (p) g.lineTo(p.x + ox, p.y + oy);
  }
}

function drawShaftShadow(g: CanvasRenderingContext2D, opts: TubeShaft3DOpts): void {
  const { points, shaftW, elevation, ox = 0, oy = 0 } = opts;
  const sDx = 1.2 + elevation * 3.5;
  const sDy = 1.8 + elevation * 4.5;
  const alpha = Math.max(0.16, 0.45 - elevation * 0.2);

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
  g.lineWidth = shaftW * (1 + elevation * 0.06);
  tracePath(g, points, ox + sDx, oy + sDy);
  g.stroke();
  g.restore();
}

function drawShaftHighlight(g: CanvasRenderingContext2D, opts: TubeShaft3DOpts): void {
  const { points, shaftW, tone, ox = 0, oy = 0 } = opts;
  const hx = -shaftW * 0.14;
  const hy = -shaftW * 0.16;

  // Specular Ridge Highlight
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  g.lineWidth = Math.max(1.0, shaftW * 0.32);
  tracePath(g, points, ox + hx, oy + hy);
  g.stroke();

  // Subtle Tone Bevel Tint
  g.strokeStyle = tone.bevel;
  g.globalAlpha = 0.42;
  g.lineWidth = Math.max(1.4, shaftW * 0.48);
  tracePath(g, points, ox + hx * 0.6, oy + hy * 0.6);
  g.stroke();
  g.restore();
}

function strokeGlow(
  g: CanvasRenderingContext2D,
  opts: TubeShaft3DOpts,
  color: string,
  width: number,
): void {
  g.save();
  g.globalAlpha *= 0.55;
  g.strokeStyle = color;
  g.lineWidth = width;
  tracePath(g, opts.points, opts.ox, opts.oy);
  g.stroke();
  g.restore();
}

export function render3DTubeShaft(g: CanvasRenderingContext2D, opts: TubeShaft3DOpts): void {
  if (opts.points.length < 2) return;
  drawShaftShadow(g, opts);

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (opts.hintPulse > 0) {
    strokeGlow(g, opts, PALETTE.hintGold, opts.shaftW + 9);
    g.strokeStyle = PALETTE.hintGold;
    g.lineWidth = opts.shaftW + 3.5;
    tracePath(g, opts.points, opts.ox, opts.oy);
    g.stroke();
  }

  // Base 3D Cylinder Body with ambient neon aura. Wide faint strokes: `shadowBlur` stutters on phones.
  strokeGlow(g, opts, opts.tone.glow, opts.shaftW + 4 + opts.elevation * 4);
  g.strokeStyle = opts.tone.fill;
  g.lineWidth = opts.shaftW * (1 + opts.elevation * 0.04);
  tracePath(g, opts.points, opts.ox, opts.oy);
  g.stroke();

  // Underbelly shade for curvature
  g.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  g.lineWidth = opts.shaftW * 0.55;
  tracePath(g, opts.points, (opts.ox ?? 0) + 0.5, (opts.oy ?? 0) + 0.7);
  g.stroke();

  drawShaftHighlight(g, opts);
  g.restore();
}

/** Chevron head: wider than the shaft, with a notch where the shaft slides in. */
function headPath(g: CanvasRenderingContext2D, size: number): void {
  g.beginPath();
  g.moveTo(size * 0.55, 0);
  g.lineTo(-size * 0.45, -size * 0.58);
  g.lineTo(-size * 0.22, 0);
  g.lineTo(-size * 0.45, size * 0.58);
  g.closePath();
}

function drawHeadShadow(g: CanvasRenderingContext2D, size: number, elevation: number): void {
  g.save();
  g.translate(1.2 + elevation * 3.5, 1.8 + elevation * 4.5);
  g.fillStyle = 'rgba(0, 0, 0, 0.32)';
  headPath(g, size);
  g.fill();
  g.restore();
}

/** Lit upper half, shaded lower half and a thin ridge between them. */
function drawHeadFacets(g: CanvasRenderingContext2D, size: number, tone: ArrowTone): void {
  g.save();
  headPath(g, size);
  g.clip();
  g.fillStyle = tone.bevel;
  g.globalAlpha = 0.55;
  g.fillRect(-size, -size, size * 2, size);
  g.fillStyle = tone.shadow;
  g.globalAlpha = 0.5;
  g.fillRect(-size, 0, size * 2, size);
  g.restore();

  g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  g.lineWidth = Math.max(1, size * 0.07);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(size * 0.5, 0);
  g.lineTo(-size * 0.2, 0);
  g.stroke();
}

export function render3DArrowHead(g: CanvasRenderingContext2D, opts: ArrowHead3DOpts): void {
  const { tip, angle, cellSize, tone, elevation } = opts;
  const size = cellSize * 0.42 * (1 + elevation * 0.06);

  g.save();
  g.translate(tip.x, tip.y);
  g.rotate(angle);
  drawHeadShadow(g, size, elevation);
  g.lineJoin = 'round';
  g.strokeStyle = tone.glow;
  g.lineWidth = size * 0.22;
  headPath(g, size);
  g.stroke();
  g.fillStyle = tone.fill;
  g.fill();
  g.lineWidth = Math.max(1, size * 0.06);
  g.strokeStyle = tone.fill;
  g.stroke();
  drawHeadFacets(g, size, tone);
  g.restore();
}
