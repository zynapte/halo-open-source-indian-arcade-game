export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export const inside = (rect: Rect, p: Point): boolean =>
  p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;

export function roundRect(ctx: CanvasRenderingContext2D, rect: Rect, radius: number): void {
  const r = Math.min(radius, rect.w / 2, rect.h / 2);
  ctx.beginPath();
  ctx.moveTo(rect.x + r, rect.y);
  ctx.arcTo(rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h, r);
  ctx.arcTo(rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h, r);
  ctx.arcTo(rect.x, rect.y + rect.h, rect.x, rect.y, r);
  ctx.arcTo(rect.x, rect.y, rect.x + rect.w, rect.y, r);
  ctx.closePath();
}

export interface TextStyle {
  font: string;
  color: string;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  at: Point,
  style: TextStyle,
): void {
  ctx.fillStyle = style.color;
  ctx.font = style.font;
  ctx.textAlign = style.align ?? 'center';
  ctx.textBaseline = style.baseline ?? 'middle';
  ctx.fillText(text, at.x, at.y);
}

export interface ButtonLook {
  fill: string;
  stroke?: string;
  text: string;
  font?: string;
  radius?: number;
}

/** A filled rounded button with a centred label. */
export function drawButton(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  label: string,
  look: ButtonLook,
): void {
  roundRect(ctx, rect, look.radius ?? 14);
  ctx.fillStyle = look.fill;
  ctx.fill();
  if (look.stroke) {
    ctx.strokeStyle = look.stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  const center = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  drawText(ctx, label, center, {
    font: look.font ?? '700 16px "Space Grotesk", system-ui, sans-serif',
    color: look.text,
  });
}

export interface GlowLook {
  from: number;
  to: number;
  inner: string;
  /** The inner colour at zero alpha; `transparent` would leave a dark fringe. */
  outer: string;
}

/** A soft halo from a gradient, far cheaper to repaint than `shadowBlur`. */
export function drawGlow(ctx: CanvasRenderingContext2D, at: Point, look: GlowLook): void {
  const gradient = ctx.createRadialGradient(at.x, at.y, look.from, at.x, at.y, look.to);
  gradient.addColorStop(0, look.inner);
  gradient.addColorStop(1, look.outer);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(at.x, at.y, look.to, 0, Math.PI * 2);
  ctx.fill();
}
