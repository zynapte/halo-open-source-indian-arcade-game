type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;

/** A spot and a size (px) for an icon. */
export interface At {
  x: number;
  y: number;
  s: number;
}

export interface StumpOptions {
  /** How many stumps (from the left) are already knocked down. */
  fallen?: number;
  /** 0..1 crash animation: stumps topple and the bails fly. */
  hit?: number;
  color?: string;
}

function drawStump(
  g: Ctx,
  at: At,
  i: number,
  look: { down: boolean; hit: number; color: string },
): void {
  const w = at.s * 0.15;
  g.save();
  g.translate(i * at.s * 0.3, at.s / 2);
  g.rotate(look.down ? (i === 0 ? 1.2 : i + 0.4 * Math.sign(i)) : i * look.hit * 0.9);
  g.fillStyle = look.down ? '#8C5A5A' : look.color;
  g.beginPath();
  g.roundRect(-w / 2, -at.s, w, at.s, w / 2);
  g.fill();
  g.restore();
}

function drawBails(g: Ctx, at: At, hit: number): void {
  g.fillStyle = '#FFC857';
  for (const side of [-1, 1]) {
    g.save();
    g.translate(
      side * at.s * 0.15 + hit * side * at.s * 0.8,
      -at.s / 2 - at.s * 0.05 - hit * at.s * 0.5,
    );
    g.rotate(hit * side * 12);
    g.fillRect(-at.s * 0.17, -at.s * 0.025, at.s * 0.34, at.s * 0.05);
    g.restore();
  }
}

/** Three stumps and two bails. Each fallen stump lies tilted; `hit` animates a crash of the rest. */
export function drawStumps(g: Ctx, at: At, opts: StumpOptions = {}): void {
  const { fallen = 0, hit = 0, color = '#F4ECD8' } = opts;
  g.save();
  g.translate(at.x, at.y);
  for (const i of [-1, 0, 1]) drawStump(g, at, i, { down: i + 1 < fallen, hit, color });
  if (fallen === 0 || hit > 0) drawBails(g, at, hit);
  g.restore();
}

export function drawBall(g: Ctx, at: { x: number; y: number }, r: number): void {
  const body = g.createRadialGradient(at.x - r * 0.35, at.y - r * 0.4, r * 0.1, at.x, at.y, r);
  body.addColorStop(0, '#FF8A8A');
  body.addColorStop(0.6, '#D62839');
  body.addColorStop(1, '#6E0F1A');
  g.fillStyle = body;
  g.beginPath();
  g.arc(at.x, at.y, r, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = Math.max(1, r * 0.1);
  g.setLineDash([r * 0.22, r * 0.18]);
  g.beginPath();
  g.arc(at.x, at.y, r * 0.62, -0.6, 0.6 + Math.PI, false);
  g.stroke();
  g.setLineDash([]);
}

/** A cricket bat: a wide blade with a ridge, a grip and a handle; `angle` swings it. */
export function drawBat(g: Ctx, at: At, color: string, angle = 0): void {
  g.save();
  g.translate(at.x, at.y);
  g.rotate(angle + 0.7);
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(-at.s * 0.24, -at.s * 0.02, at.s * 0.48, at.s * 0.66, at.s * 0.14);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(-at.s * 0.02, at.s * 0.04, at.s * 0.04, at.s * 0.54);
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(-at.s * 0.07, -at.s * 0.5, at.s * 0.14, at.s * 0.5, at.s * 0.06);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.fillRect(-at.s * 0.075, -at.s * 0.46, at.s * 0.15, at.s * 0.2);
  g.restore();
}

export function drawShield(g: Ctx, at: At, color: string): void {
  const { x, y, s } = at;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - s * 0.5);
  g.lineTo(x + s * 0.4, y - s * 0.32);
  g.lineTo(x + s * 0.4, y + s * 0.05);
  g.quadraticCurveTo(x + s * 0.4, y + s * 0.35, x, y + s * 0.52);
  g.quadraticCurveTo(x - s * 0.4, y + s * 0.35, x - s * 0.4, y + s * 0.05);
  g.lineTo(x - s * 0.4, y - s * 0.32);
  g.closePath();
  g.fill();
}

export function drawBolt(g: Ctx, at: At, color: string): void {
  const { x, y, s } = at;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x + s * 0.1, y - s * 0.52);
  g.lineTo(x - s * 0.3, y + s * 0.08);
  g.lineTo(x - s * 0.02, y + s * 0.08);
  g.lineTo(x - s * 0.12, y + s * 0.52);
  g.lineTo(x + s * 0.3, y - s * 0.1);
  g.lineTo(x + s * 0.02, y - s * 0.1);
  g.closePath();
  g.fill();
}

export function drawFlag(g: Ctx, at: At, color: string): void {
  const { x, y, s } = at;
  g.fillStyle = color;
  g.fillRect(x - s * 0.32, y - s * 0.5, s * 0.08, s);
  g.beginPath();
  g.moveTo(x - s * 0.24, y - s * 0.5);
  g.lineTo(x + s * 0.34, y - s * 0.28);
  g.lineTo(x - s * 0.24, y - s * 0.06);
  g.closePath();
  g.fill();
}
