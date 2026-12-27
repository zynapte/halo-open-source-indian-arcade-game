import { COLORS, CONFIG } from '../config';
import type { Vec } from '../logic/frame';
import { previewShot } from '../logic/aim';
import { speedForPull, travelDistance, type CarromPiece } from '../logic/physics';

type Ctx = CanvasRenderingContext2D;

function line(g: Ctx, a: Vec, b: Vec): void {
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.stroke();
}

function powerColor(power: number): string {
  if (power < 0.4) return COLORS.good;
  return power < 0.75 ? COLORS.gold : COLORS.bad;
}

/** The elastic band behind the striker: longer and redder with more power. */
function drawBand(g: Ctx, striker: CarromPiece, pull: Vec, power: number): void {
  const tail = { x: striker.x + pull.x, y: striker.y + pull.y };
  g.save();
  g.lineCap = 'round';
  g.lineWidth = 5;
  g.strokeStyle = powerColor(power);
  line(g, striker, tail);
  g.beginPath();
  g.arc(tail.x, tail.y, 7, 0, Math.PI * 2);
  g.fillStyle = powerColor(power);
  g.fill();
  g.restore();
}

function drawPath(g: Ctx, from: Vec, to: Vec): void {
  g.save();
  g.setLineDash([7, 7]);
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  line(g, from, to);
  g.setLineDash([]);
  g.beginPath();
  g.arc(to.x, to.y, CONFIG.strikerRadius, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(58,167,255,0.9)';
  g.lineWidth = 2;
  g.stroke();
  g.restore();
}

function drawTargetIndicator(
  g: Ctx,
  target: CarromPiece,
  push: Vec,
  opts: { power: number; clockMs: number },
): void {
  g.save();
  g.strokeStyle = COLORS.gold;
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(target.x, target.y, target.radius + 3 + Math.sin(opts.clockMs / 120) * 1.5, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([4, 6]);
  g.lineCap = 'round';
  const reach = 50 + opts.power * 110;
  line(g, target, { x: target.x + push.x * reach, y: target.y + push.y * reach });
  g.restore();
}

export interface AimOptions {
  pull: Vec;
  pieces: readonly CarromPiece[];
  clockMs: number;
}

export function computeAimEndpoint(
  striker: Vec,
  dir: Vec,
  collisionEnd: Vec,
  pullLen: number,
): { end: Vec; reached: boolean } {
  const hitDist = Math.hypot(collisionEnd.x - striker.x, collisionEnd.y - striker.y);
  const reach = travelDistance(speedForPull(pullLen));
  const actualDist = Math.min(hitDist, reach);
  return {
    end: { x: striker.x + dir.x * actualDist, y: striker.y + dir.y * actualDist },
    reached: reach >= hitDist,
  };
}

/** Aim helper: where the striker will go, which coin it meets and where that coin will fly. */
export function drawAim(g: Ctx, striker: CarromPiece, opts: AimOptions): void {
  const len = Math.hypot(opts.pull.x, opts.pull.y);
  if (len < CONFIG.minPull) return;
  const power = Math.min(1, len / CONFIG.maxPull);
  const dir = { x: -opts.pull.x / len, y: -opts.pull.y / len };
  drawBand(g, striker, opts.pull, power);
  const preview = previewShot(striker, dir, opts.pieces);
  const { end, reached } = computeAimEndpoint(striker, dir, preview.end, len);
  drawPath(g, striker, end);
  if (!reached || !preview.target || !preview.push) return;
  drawTargetIndicator(g, preview.target, preview.push, { power, clockMs: opts.clockMs });
}
