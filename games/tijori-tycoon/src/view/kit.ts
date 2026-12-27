import { drawText, roundRect, type Rect } from '@halo/game-utils';

type Ctx = CanvasRenderingContext2D;
export const FONT = '"Space Grotesk", system-ui, sans-serif';

export function panel(g: Ctx, rect: Rect, fill: string, radius = 14): void {
  roundRect(g, rect, radius);
  g.fillStyle = fill;
  g.fill();
}

export function label(
  g: Ctx,
  text: string,
  at: { x: number; y: number },
  style: { font: string; color: string; align?: CanvasTextAlign },
): void {
  drawText(g, text, at, {
    font: `${style.font} ${FONT}`,
    color: style.color,
    align: style.align ?? 'left',
  });
}
