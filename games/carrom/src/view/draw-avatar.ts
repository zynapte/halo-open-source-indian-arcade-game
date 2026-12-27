import { drawText, roundRect } from '@halo/game-utils';

type Ctx = CanvasRenderingContext2D;

const FONT = '"Space Grotesk", system-ui, sans-serif';

export interface AvatarOpts {
  at: { x: number; y: number; size: number };
  active: boolean;
  isLeft: boolean;
  level: number;
}

function drawStarBadge(g: Ctx, x: number, y: number, text: string): void {
  const w = 23;
  const h = 12;
  roundRect(g, { x: x - w / 2, y: y - h / 2, w, h }, 3.5);
  const grad = g.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
  grad.addColorStop(0, '#FFE899');
  grad.addColorStop(1, '#D99B16');
  g.fillStyle = grad;
  g.fill();
  g.lineWidth = 0.8;
  g.strokeStyle = '#FFF8D6';
  g.stroke();

  drawText(
    g,
    `★ ${text}`,
    { x, y: y + 3 },
    {
      font: `800 8px ${FONT}`,
      color: '#261401',
      align: 'center',
    },
  );
}

function drawAvatarPortrait(
  g: Ctx,
  at: { x: number; y: number; size: number },
  isLeft: boolean,
): void {
  const { x, y, size } = at;
  g.save();
  roundRect(g, { x: x + 1.5, y: y + 1.5, w: size - 3, h: size - 3 }, 8);
  g.clip();

  const cx = x + size / 2;
  const cy = y + size / 2;
  const bg = g.createRadialGradient(cx, cy - 6, 2, cx, cy, size * 0.7);
  bg.addColorStop(0, isLeft ? '#5C2818' : '#4A1D44');
  bg.addColorStop(1, isLeft ? '#1A0C08' : '#130615');
  g.fillStyle = bg;
  g.fillRect(x, y, size, size);

  g.beginPath();
  g.arc(cx, y + size + 7, size * 0.5, 0, Math.PI * 2);
  g.fillStyle = isLeft ? '#2B4A78' : '#72284C';
  g.fill();

  g.beginPath();
  g.arc(cx, cy + 1, size * 0.25, 0, Math.PI * 2);
  g.fillStyle = isLeft ? '#E8B692' : '#F2C6A9';
  g.fill();

  g.beginPath();
  g.arc(cx, cy - 3, size * 0.26, Math.PI * 0.8, Math.PI * 2.2);
  if (!isLeft) {
    g.lineTo(cx + size * 0.3, cy + size * 0.35);
    g.lineTo(cx - size * 0.3, cy + size * 0.35);
  }
  g.fillStyle = isLeft ? '#211612' : '#1D1217';
  g.fill();
  g.restore();
}

export function drawAvatarBox(g: Ctx, opts: AvatarOpts): void {
  const { at, active, isLeft, level } = opts;
  const { x, y, size } = at;
  g.save();
  if (active) {
    g.shadowColor = 'rgba(255, 215, 104, 0.75)';
    g.shadowBlur = 10;
  }
  roundRect(g, { x, y, w: size, h: size }, 9);
  g.fillStyle = isLeft ? '#2A160E' : '#1E1428';
  g.fill();
  g.lineWidth = active ? 2 : 1.2;
  g.strokeStyle = active ? '#FFE082' : 'rgba(229, 191, 112, 0.45)';
  g.stroke();
  g.restore();

  drawAvatarPortrait(g, at, isLeft);
  drawStarBadge(g, isLeft ? x + 7 : x + size - 7, y + 2, String(level));
}

export function drawGoldCoinsStack(g: Ctx, cx: number, cy: number): void {
  const drawCoin = (ox: number, oy: number) => {
    g.save();
    g.translate(cx + ox, cy + oy);
    g.scale(1, 0.65);
    const fill = g.createRadialGradient(-2, -3, 1, 0, 0, 10);
    fill.addColorStop(0, '#FFF5C2');
    fill.addColorStop(0.5, '#F5C542');
    fill.addColorStop(0.9, '#B8820A');
    fill.addColorStop(1, '#664502');
    g.beginPath();
    g.arc(0, 0, 10, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = '#FFE899';
    g.stroke();
    g.restore();
  };
  drawCoin(-5, 3);
  drawCoin(5, 2);
  drawCoin(0, -3);
}
