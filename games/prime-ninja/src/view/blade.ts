import type { BladePoint } from '../logic/types';

type Ctx = CanvasRenderingContext2D;

function drawBladePass(g: Ctx, active: readonly BladePoint[], isCore: boolean): void {
  g.shadowColor = isCore ? '#FFFFFF' : '#00F0FF';
  g.shadowBlur = isCore ? 4 : 14;
  g.strokeStyle = isCore ? '#FFFFFF' : '#00F0FF';

  for (let i = 0; i < active.length - 1; i += 1) {
    const p1 = active[i]!;
    const p2 = active[i + 1]!;
    const progress = (i + 1) / active.length;

    g.lineWidth = Math.max(1, progress * (isCore ? 4 : 9));
    g.globalAlpha = Math.min(1, progress * (isCore ? 1.2 : 0.9));

    g.beginPath();
    g.moveTo(p1.x, p1.y);
    g.lineTo(p2.x, p2.y);
    g.stroke();
  }
}

export function drawBladeTrail(
  g: Ctx,
  points: readonly BladePoint[],
  now: number,
  maxDurationMs: number,
): void {
  const active = points.filter((p) => now - p.t <= maxDurationMs);
  if (active.length < 2) return;

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  drawBladePass(g, active, false);
  drawBladePass(g, active, true);

  const tip = active[active.length - 1]!;
  g.fillStyle = '#FFFFFF';
  g.shadowColor = '#00F0FF';
  g.shadowBlur = 12;
  g.beginPath();
  g.arc(tip.x, tip.y, 4.5, 0, Math.PI * 2);
  g.fill();

  g.restore();
}
