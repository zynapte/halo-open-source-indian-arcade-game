import { drawText } from '@halo/game-utils';
import type { FlyingTarget, HalfTarget, TargetKind } from '../logic/types';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';

function createSpecialGrad(g: Ctx, r: number, kind: TargetKind): CanvasGradient {
  const grad = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  if (kind === 'bomb') {
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.5, '#1E293B');
    grad.addColorStop(1, '#020617');
  } else if (kind === 'freeze') {
    grad.addColorStop(0, '#E0F2FE');
    grad.addColorStop(0.4, '#38BDF8');
    grad.addColorStop(1, '#0369A1');
  } else if (kind === 'frenzy') {
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.4, '#F97316');
    grad.addColorStop(1, '#C2410C');
  } else {
    grad.addColorStop(0, '#A7F3D0');
    grad.addColorStop(0.4, '#10B981');
    grad.addColorStop(1, '#065F46');
  }
  return grad;
}

function createOrbGrad(
  g: Ctx,
  r: number,
  look: { isGolden: boolean; isPrime: boolean; kind: TargetKind },
): CanvasGradient {
  if (look.kind !== 'number') return createSpecialGrad(g, r, look.kind);
  const grad = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  if (look.isGolden) {
    grad.addColorStop(0, '#FFFBEB');
    grad.addColorStop(0.3, '#FDE047');
    grad.addColorStop(0.8, '#D97706');
    grad.addColorStop(1, '#92400E');
  } else if (look.isPrime) {
    grad.addColorStop(0, '#A5F3FC');
    grad.addColorStop(0.35, '#06B6D4');
    grad.addColorStop(0.85, '#0284C7');
    grad.addColorStop(1, '#0C4A6E');
  } else {
    grad.addColorStop(0, '#FDA4AF');
    grad.addColorStop(0.35, '#F43F5E');
    grad.addColorStop(0.85, '#BE123C');
    grad.addColorStop(1, '#4C0519');
  }
  return grad;
}

function drawSpecialLabel(g: Ctx, kind: TargetKind): void {
  const icon = kind === 'bomb' ? '💣' : kind === 'freeze' ? '❄️' : kind === 'frenzy' ? '🔥' : '🛡️';
  const label = kind.toUpperCase();
  drawText(
    g,
    icon,
    { x: 0, y: -4 },
    { font: `24px ${FONT}`, color: '#FFFFFF', align: 'center', baseline: 'middle' },
  );
  drawText(
    g,
    label,
    { x: 0, y: 16 },
    { font: `800 8.5px ${FONT}`, color: '#FFFFFF', align: 'center', baseline: 'middle' },
  );
}

function drawOrbLabels(
  g: Ctx,
  target: { value: number; isPrime: boolean; isGolden: boolean; kind: TargetKind },
): void {
  if (target.kind !== 'number') {
    drawSpecialLabel(g, target.kind);
    return;
  }

  const { value, isPrime, isGolden } = target;
  const numStr = String(value);
  const fontSize = numStr.length >= 3 ? 24 : 28;
  const textColor = isGolden ? '#451A03' : '#FFFFFF';

  drawText(
    g,
    numStr,
    { x: 0, y: isPrime ? -3 : 0 },
    { font: `800 ${fontSize}px ${FONT}`, color: textColor, align: 'center', baseline: 'middle' },
  );

  if (isPrime) {
    drawText(
      g,
      isGolden ? '★ GOLD ★' : 'PRIME',
      { x: 0, y: 15 },
      {
        font: `700 8.5px ${FONT}`,
        color: isGolden ? '#78350F' : '#E0F2FE',
        align: 'center',
        baseline: 'middle',
      },
    );
  }
}

export function drawTarget(g: Ctx, target: FlyingTarget): void {
  if (target.sliced && target.halves) {
    drawHalf(g, target.halves[0]!);
    drawHalf(g, target.halves[1]!);
    return;
  }

  const { x, y, radius: r, rotation } = target;
  g.save();
  g.translate(x, y);
  g.rotate(rotation);

  g.fillStyle = createOrbGrad(g, r, target);
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = 'rgba(255, 255, 255, 0.35)';
  g.beginPath();
  g.ellipse(-r * 0.3, -r * 0.42, r * 0.42, r * 0.22, -Math.PI / 4, 0, Math.PI * 2);
  g.fill();

  g.rotate(-rotation);
  drawOrbLabels(g, target);
  g.restore();
}

function clipHalf(g: Ctx, r: number, angle: number, isLeft: boolean): void {
  const dir = isLeft ? 1 : -1;
  const nx = -Math.sin(angle) * dir;
  const ny = Math.cos(angle) * dir;

  g.beginPath();
  const startA = angle + (isLeft ? 0 : Math.PI);
  g.arc(0, 0, r * 1.05, startA, startA + Math.PI);
  g.lineTo(nx * r * 1.5, ny * r * 1.5);
  g.closePath();
  g.clip();
}

export function drawHalf(g: Ctx, half: HalfTarget): void {
  if (half.alpha <= 0.01) return;
  const { x, y, radius: r, rotation, sliceAngle, isLeft, alpha } = half;
  const localAngle = sliceAngle - rotation;

  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y);
  g.rotate(rotation);

  g.save();
  clipHalf(g, r, localAngle, isLeft);
  g.fillStyle = createOrbGrad(g, r, half);
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();

  g.rotate(-rotation);
  drawOrbLabels(g, half);
  g.restore();

  g.rotate(localAngle);
  g.strokeStyle = half.isGolden ? '#FEF08A' : half.isPrime ? '#E0F2FE' : '#FECDD3';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-r, 0);
  g.lineTo(r, 0);
  g.stroke();
  g.restore();
}
