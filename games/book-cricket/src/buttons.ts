import { inside, roundRect, type Point, type Rect } from '@halo/game-utils';
import { CONFIG, type Style } from './config';
import { drawBat, drawBolt, drawShield, type At } from './icons';

type Ctx = CanvasRenderingContext2D;

export interface StyleButton {
  style: Style;
  rect: Rect;
}

export const styleAt = (buttons: StyleButton[], p: Point): Style | null =>
  buttons.find((b) => inside(b.rect, p))?.style ?? null;

const ICON: Record<Style, (g: Ctx, at: At, color: string) => void> = {
  safe: drawShield,
  normal: (g, at, color) => drawBat(g, at, color),
  slog: drawBolt,
};
const TINT: Record<Style, string> = { safe: '#4DA3FF', normal: '#34D399', slog: '#FF7A45' };

/** Risk and reward as two meters: red = chance of being out, gold = chance of a four or a six. */
function drawMeters(g: Ctx, rect: Rect, style: Style): void {
  const w = CONFIG.weights[style];
  const out = (w[0] ?? 0) / 100;
  const boundary = ((w[4] ?? 0) + (w[6] ?? 0)) / 100;
  const x = rect.x + 14;
  const width = rect.w - 28;
  const rows = [
    { frac: out / 0.3, color: CONFIG.colors.bad },
    { frac: boundary / 0.45, color: CONFIG.colors.gold },
  ];
  rows.forEach((row, i) => {
    const y = rect.y + rect.h - 22 + i * 9;
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(x, y, width, 5);
    g.fillStyle = row.color;
    g.fillRect(x, y, width * Math.min(1, row.frac), 5);
  });
}

export function drawButtons(g: Ctx, buttons: StyleButton[], enabled: boolean): void {
  buttons.forEach(({ style, rect }) => {
    roundRect(g, rect, 18);
    const tint = TINT[style];
    const fill = g.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
    fill.addColorStop(0, enabled ? '#27402F' : '#1A2620');
    fill.addColorStop(1, enabled ? '#16261D' : '#111A15');
    g.fillStyle = fill;
    g.fill();
    g.save();
    if (enabled) {
      g.shadowColor = tint;
      g.shadowBlur = 14;
    }
    ICON[style](
      g,
      { x: rect.x + rect.w / 2, y: rect.y + rect.h * 0.38, s: rect.h * 0.52 },
      enabled ? tint : '#5B6B62',
    );
    g.restore();
    drawMeters(g, rect, style);
  });
}
