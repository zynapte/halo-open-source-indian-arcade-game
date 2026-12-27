import type { Rect } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { TubeState } from '../logic/types';
import { drawContactShadow, drawCork, drawGlassBack, drawGlassFront } from './glass';
import { drawLiquid, type Layer, type LiquidOpts } from './liquid';

type Ctx = CanvasRenderingContext2D;

export { drawContactShadow } from './glass';
export { segHeight, type Layer } from './liquid';

/** Per-tube animation state, owned by the game and advanced every frame. */
export interface TubeFx {
  lift: number; // 0..1 (springs, may overshoot)
  vel: number;
  wobble: number; // 0..1 liquid slosh energy
  cork: number; // 0..1 cork drop progress
  pulse: number; // 0..1 completion ring progress (1 = idle)
}

export const newTubeFx = (completed: boolean): TubeFx => ({
  lift: 0,
  vel: 0,
  wobble: 0,
  cork: completed ? 1 : 0,
  pulse: 1,
});

/** Draws one glass tube in its own local space (origin = top-left of the tube). */
export function drawTubeLocal(g: Ctx, bounds: Rect, opts: LiquidOpts): void {
  const size = { w: bounds.w, h: bounds.h };
  drawGlassBack(g, size);
  drawLiquid(g, size, opts);
  drawGlassFront(g, size);
}

export interface TubeDrawOpts {
  selected: boolean;
  isCompleted: boolean;
  fx: TubeFx;
  time: number;
  inflow?: Layer;
}

function drawSelectionGlow(g: Ctx, bounds: Rect, lift: number, fx: TubeFx): void {
  const cx = bounds.x + bounds.w / 2;
  const cy = bounds.y + bounds.h / 2 - lift;
  const glow = g.createRadialGradient(cx, cy, 4, cx, cy, bounds.h * 0.75);
  glow.addColorStop(0, `rgba(6, 182, 212, ${0.26 * Math.min(1, fx.lift)})`);
  glow.addColorStop(1, 'rgba(6, 182, 212, 0)');
  g.fillStyle = glow;
  g.fillRect(cx - bounds.h, cy - bounds.h, bounds.h * 2, bounds.h * 2);
}

function drawCompletionRing(g: Ctx, bounds: Rect, p: number): void {
  g.save();
  g.globalAlpha = (1 - p) * 0.8;
  g.lineWidth = 2.5 * (1 - p) + 0.5;
  g.strokeStyle = CONFIG.colors.gold;
  g.beginPath();
  g.ellipse(
    bounds.x + bounds.w / 2,
    bounds.y + bounds.h * 0.5,
    bounds.w * (0.7 + p * 0.9),
    bounds.h * (0.55 + p * 0.25),
    0,
    0,
    Math.PI * 2,
  );
  g.stroke();
  g.restore();
}

export function drawTube(g: Ctx, tube: TubeState, bounds: Rect, opts: TubeDrawOpts): void {
  const { fx, time, inflow, isCompleted } = opts;
  const lift = fx.lift * CONFIG.liftHeight;
  const bob = fx.lift > 0.5 ? Math.sin(time * 4) * 1.6 * fx.lift : 0;
  const { w, h } = bounds;

  drawContactShadow(g, bounds, fx.lift);
  if (fx.lift > 0.04) drawSelectionGlow(g, bounds, lift, fx);

  const layers: Layer[] = tube.segments.map((c) => ({ colorId: c, amount: 1 }));
  if (inflow) layers.push(inflow);

  g.save();
  g.translate(bounds.x, bounds.y - lift + bob);
  // Gentle sway around the base while held up.
  g.translate(w / 2, h);
  g.rotate(Math.sin(time * 3.2) * 0.018 * Math.min(1, Math.max(0, fx.lift)));
  g.translate(-w / 2, -h);
  drawTubeLocal(g, bounds, { layers, tilt: 0, time, wobble: fx.wobble });
  if (isCompleted && fx.cork > 0) drawCork(g, w, fx.cork);
  g.restore();

  if (isCompleted && fx.pulse < 1) drawCompletionRing(g, bounds, fx.pulse);
}
