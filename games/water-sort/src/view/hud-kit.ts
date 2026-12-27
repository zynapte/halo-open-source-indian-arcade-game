import { roundRect, type Point, type Rect } from '@halo/game-utils';

type Ctx = CanvasRenderingContext2D;

export const FONT = '"Space Grotesk", system-ui, sans-serif';

/** Lucide icon geometry (24x24 viewBox), drawn as stroked canvas paths. */
const ICONS = {
  undo: ['M9 14 4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11'],
  restart: ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5'],
  timer: ['M10 2h4', 'M12 14l3-3', 'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0'],
  check: ['M21.801 10A10 10 0 1 1 17 3.335', 'm9 11 3 3L22 4'],
} as const;

export type IconName = keyof typeof ICONS;

export interface IconStyle {
  size: number;
  color: string;
}

export function drawIcon(g: Ctx, name: IconName, at: Point, style: IconStyle): void {
  g.save();
  g.translate(at.x - style.size / 2, at.y - style.size / 2);
  g.scale(style.size / 24, style.size / 24);
  g.lineWidth = 2;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = style.color;
  for (const d of ICONS[name]) g.stroke(new Path2D(d));
  g.restore();
}

export function glassPanel(g: Ctx, rect: Rect, radius: number, alpha = 0.06): void {
  roundRect(g, rect, radius);
  const fill = g.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  fill.addColorStop(0, `rgba(255,255,255,${alpha + 0.04})`);
  fill.addColorStop(1, `rgba(255,255,255,${alpha})`);
  g.fillStyle = fill;
  g.fill();
}
