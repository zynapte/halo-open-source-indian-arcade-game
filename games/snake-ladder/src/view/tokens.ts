import { drawText } from '@halo/game-utils';
import type { Pose } from '../mover';
import { centre, type Geometry } from './board-view';
import type { Spot } from '../mover';

type Ctx = CanvasRenderingContext2D;

export interface TokenLook {
  color: string;
  /** Sideways shift in cells so players sharing a square do not overlap. */
  offset: number;
  label: string;
  /** Radius in cells. */
  radius: number;
  /** Seconds, for the turn pulse. */
  time: number;
  active: boolean;
}

/** A glowing counter that hops (lifts off a ground shadow), squashes and spins with its pose. */
export function drawToken(
  ctx: Ctx,
  geo: Geometry,
  at: { spot: Spot; pose: Pose },
  look: TokenLook,
): void {
  const c = centre(geo, at.spot);
  const x = c.x + look.offset * geo.cell;
  const r = geo.cell * look.radius * at.pose.scale;
  const lift = at.pose.lift * geo.cell;
  drawShadow(ctx, { x, y: c.y + r * 0.7 }, r, lift);
  if (look.active) drawPulse(ctx, { x, y: c.y - lift }, r, look);
  ctx.save();
  ctx.translate(x, c.y - lift);
  ctx.rotate(at.pose.spin);
  ctx.shadowColor = look.color;
  ctx.shadowBlur = 10;
  ctx.fillStyle = look.color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const font = `800 ${Math.round(r)}px "Space Grotesk", system-ui, sans-serif`;
  drawText(ctx, look.label, { x, y: c.y - lift + 1 }, { font, color: '#0F0B1A' });
}

function drawShadow(ctx: Ctx, at: { x: number; y: number }, r: number, lift: number): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0.1, 0.4 - lift / (r * 6));
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, r * (0.9 - lift / (r * 8)), r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPulse(ctx: Ctx, at: { x: number; y: number }, r: number, look: TokenLook): void {
  const wave = (Math.sin(look.time * 4) + 1) / 2;
  ctx.save();
  ctx.globalAlpha = 0.55 - wave * 0.4;
  ctx.strokeStyle = look.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(at.x, at.y, r * (1.25 + wave * 0.5), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
