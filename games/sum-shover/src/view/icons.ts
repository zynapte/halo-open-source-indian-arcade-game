/** Lucide icon geometry (24x24 viewBox), drawn as stroked canvas paths. */
const ICONS = {
  undo: ['M9 14 4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11'],
  restart: ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5'],
  timer: ['M10 2h4', 'M12 14l3-3', 'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0'],
} as const;

export type IconName = keyof typeof ICONS;

export interface IconStyle {
  size: number;
  color: string;
}

export function drawIcon(
  ctx: CanvasRenderingContext2D,
  name: IconName,
  at: { x: number; y: number },
  style: IconStyle,
): void {
  ctx.save();
  ctx.translate(at.x - style.size / 2, at.y - style.size / 2);
  ctx.scale(style.size / 24, style.size / 24);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = style.color;
  for (const d of ICONS[name]) ctx.stroke(new Path2D(d));
  ctx.restore();
}
