import { apply, norm, type M3, type V3 } from '@halo/game-utils';

type Ctx = CanvasRenderingContext2D;

export interface Disc {
  x: number;
  y: number;
  r: number;
}

export interface SphereLook {
  hue: number;
  /** Silver shooter instead of a coloured glass marble. */
  steel: boolean;
  /** Current 3D orientation; rolling rotates it so the swirls travel across the surface. */
  orient: M3;
  alpha: number;
}

const TAU = Math.PI * 2;

/** Points on the glass sphere that carry the coloured swirls, as unit vectors. */
const SWIRLS: readonly V3[] = [
  norm([0.55, 0.3, 0.8]),
  norm([-0.7, 0.15, 0.65]),
  norm([0.1, -0.85, 0.5]),
  norm([0.35, 0.9, -0.3]),
  norm([-0.5, -0.3, -0.8]),
  norm([0.8, -0.2, -0.55]),
];

/** Great-circle ribbons (the glass "cat-eye" bands), by their normal vector. */
const RIBBONS: readonly V3[] = [norm([0.3, 0.9, 0.25]), norm([-0.8, 0.2, 0.55])];

function body(g: Ctx, d: Disc, look: SphereLook): void {
  const grad = g.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.35, d.r * 0.05, d.x, d.y, d.r);
  if (look.steel) {
    grad.addColorStop(0, '#E6EDF5');
    grad.addColorStop(0.6, '#8FA0B3');
    grad.addColorStop(1, '#3E4A58');
  } else {
    grad.addColorStop(0, `hsl(${look.hue} 88% 66%)`);
    grad.addColorStop(0.6, `hsl(${look.hue} 80% 42%)`);
    grad.addColorStop(1, `hsl(${look.hue} 70% 20%)`);
  }
  g.fillStyle = grad;
  g.beginPath();
  g.arc(d.x, d.y, d.r, 0, TAU);
  g.fill();
}

function swirls(g: Ctx, d: Disc, look: SphereLook): void {
  SWIRLS.forEach((point, i) => {
    const p = apply(look.orient, point);
    const front = p[2];
    const major = d.r * 0.32;
    const minor = major * Math.max(0.14, Math.abs(front));
    const hue = look.hue + (i % 3) * 38 - 38;
    g.fillStyle = look.steel ? 'rgba(255,255,255,0.5)' : `hsl(${hue} 90% ${i % 2 ? 78 : 58}%)`;
    g.globalAlpha = look.alpha * (front > 0 ? 0.8 : 0.28);
    g.beginPath();
    g.ellipse(
      d.x + p[0] * d.r * 0.8,
      d.y + p[1] * d.r * 0.8,
      major,
      minor,
      Math.atan2(p[1], p[0]) + Math.PI / 2,
      0,
      TAU,
    );
    g.fill();
  });
  g.globalAlpha = look.alpha;
}

function ribbons(g: Ctx, d: Disc, look: SphereLook): void {
  g.lineWidth = Math.max(1.2, d.r * 0.14);
  RIBBONS.forEach((normal, i) => {
    const n = apply(look.orient, normal);
    g.strokeStyle = i ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.45)';
    g.beginPath();
    g.ellipse(
      d.x,
      d.y,
      d.r * 0.84,
      d.r * 0.84 * Math.max(0.05, Math.abs(n[2])),
      Math.atan2(n[1], n[0]) + Math.PI / 2,
      0,
      TAU,
    );
    g.stroke();
  });
}

function shading(g: Ctx, d: Disc): void {
  const edge = g.createRadialGradient(d.x, d.y, d.r * 0.5, d.x, d.y, d.r);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = edge;
  g.beginPath();
  g.arc(d.x, d.y, d.r, 0, TAU);
  g.fill();
  const bounce = g.createRadialGradient(
    d.x + d.r * 0.45,
    d.y + d.r * 0.5,
    0,
    d.x + d.r * 0.45,
    d.y + d.r * 0.5,
    d.r * 0.7,
  );
  bounce.addColorStop(0, 'rgba(255,255,255,0.22)');
  bounce.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = bounce;
  g.beginPath();
  g.arc(d.x, d.y, d.r, 0, TAU);
  g.fill();
}

function specular(g: Ctx, d: Disc): void {
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  g.ellipse(d.x - d.r * 0.34, d.y - d.r * 0.4, d.r * 0.3, d.r * 0.16, -0.6, 0, TAU);
  g.fill();
  g.fillStyle = '#FFFFFF';
  g.beginPath();
  g.arc(d.x - d.r * 0.2, d.y - d.r * 0.52, d.r * 0.07, 0, TAU);
  g.fill();
}

/** A glass (or steel) marble: tinted body, swirls and ribbons that follow `orient`, edge shading and gloss. */
export function drawSphere(g: Ctx, d: Disc, look: SphereLook): void {
  g.save();
  g.globalAlpha = look.alpha;
  g.beginPath();
  g.arc(d.x, d.y, d.r, 0, TAU);
  g.clip();
  body(g, d, look);
  swirls(g, d, look);
  ribbons(g, d, look);
  shading(g, d);
  specular(g, d);
  g.restore();
  g.save();
  g.globalAlpha = look.alpha * 0.5;
  g.strokeStyle = 'rgba(0,0,0,0.6)';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(d.x, d.y, d.r, 0, TAU);
  g.stroke();
  g.restore();
}

/** Soft shadow cast to the lower right; it spreads and fades as the marble lifts off the ground. */
export function drawShadow(g: Ctx, d: Disc, lift: number): void {
  const x = d.x + d.r * 0.24 + lift * 0.55;
  const y = d.y + d.r * 0.32 + lift * 0.8;
  const spread = d.r * (1.05 + lift * 0.012);
  const alpha = 0.5 / (1 + lift / (d.r * 1.6));
  const grad = g.createRadialGradient(x, y, d.r * 0.15, x, y, spread);
  grad.addColorStop(0, `rgba(0,0,0,${alpha})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.ellipse(x, y, spread, spread * 0.92, 0, 0, TAU);
  g.fill();
}
