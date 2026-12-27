import { edges, type Pt, type Spine } from './snake-spine';

type Ctx = CanvasRenderingContext2D;

export interface Palette {
  base: string;
  dark: string;
  pattern: string;
  belly: string;
}

export const PALETTES: readonly Palette[] = [
  { base: '#3E9B5B', dark: '#12351F', pattern: '#1B5E36', belly: '#CFE8A9' },
  { base: '#C28A2C', dark: '#3E2706', pattern: '#6B4210', belly: '#F2D9A0' },
  { base: '#C0453A', dark: '#3D100C', pattern: '#7A1F18', belly: '#F4C9A8' },
  { base: '#7C62C4', dark: '#261A52', pattern: '#4A3490', belly: '#DAD0F2' },
  { base: '#2A93A8', dark: '#0B3340', pattern: '#145A6B', belly: '#BFE6EC' },
  { base: '#8E9440', dark: '#2F3210', pattern: '#555A1E', belly: '#E4E6B0' },
];

const TAU = Math.PI * 2;
const BLOTCH_EVERY = 3;

function tracePath(g: Ctx, left: Pt[], right: Pt[]): void {
  g.beginPath();
  left.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
  for (let i = right.length - 1; i >= 0; i -= 1) {
    const p = right[i] as Pt;
    g.lineTo(p.x, p.y);
  }
  g.closePath();
}

/** Body: soft shadow, base colour, light belly edge, dorsal blotches and a gloss line. */
export function drawBody(g: Ctx, spine: Spine, palette: Palette): void {
  const { left, right } = edges(spine);
  g.save();
  g.translate(2, 3);
  tracePath(g, left, right);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fill();
  g.restore();

  tracePath(g, left, right);
  g.fillStyle = palette.base;
  g.fill();
  g.lineWidth = 1.6;
  g.strokeStyle = palette.dark;
  g.stroke();

  g.save();
  tracePath(g, left, right);
  g.clip();
  const inner = edges(spine, 0.55);
  tracePath(g, inner.left, inner.right);
  g.fillStyle = palette.belly;
  g.globalAlpha = 0.22;
  g.fill();
  g.globalAlpha = 1;
  drawBlotches(g, spine, palette);
  g.restore();
  drawGloss(g, edges(spine, 0.62).left);
}

function drawBlotches(g: Ctx, spine: Spine, palette: Palette): void {
  g.fillStyle = palette.pattern;
  for (let i = 3; i < spine.pts.length - 2; i += BLOTCH_EVERY) {
    const p = spine.pts[i] as Pt;
    const t = spine.tan[i] as Pt;
    const w = (spine.half[i] ?? 0) * 0.78;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(Math.atan2(t.y, t.x));
    g.beginPath();
    g.moveTo(-w * 0.55, 0);
    g.lineTo(0, -w);
    g.lineTo(w * 0.55, 0);
    g.lineTo(0, w);
    g.closePath();
    g.globalAlpha = 0.85;
    g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}

function drawGloss(g: Ctx, line: Pt[]): void {
  g.beginPath();
  line.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.lineWidth = 1.4;
  g.lineCap = 'round';
  g.stroke();
}

export interface HeadPose {
  /** Seconds; drives the tongue flick. */
  time: number;
  /** 0..1 lunge/open-mouth amount while biting a token. */
  strike: number;
  /** Unique per snake so tongues do not flick together. */
  seed: number;
}

/** Head with eyes, nostrils and a flicking forked tongue, facing away from the body. */
export function drawHead(g: Ctx, spine: Spine, palette: Palette, pose: HeadPose): void {
  const p = spine.pts[0] as Pt;
  const t = spine.tan[0] as Pt;
  const size = (spine.half[2] ?? 6) * 1.25;
  const lunge = size * 0.5 * pose.strike;
  g.save();
  g.translate(p.x - t.x * lunge, p.y - t.y * lunge);
  g.rotate(Math.atan2(-t.y, -t.x));
  drawTongue(g, size, pose);
  headShape(g, size, palette, pose.strike);
  drawFace(g, size, pose.strike);
  g.restore();
}

function headShape(g: Ctx, s: number, palette: Palette, strike: number): void {
  g.beginPath();
  g.moveTo(-s * 0.9, -s * 0.7);
  g.quadraticCurveTo(s * 0.3, -s * 1.05, s * 1.35, -s * 0.28);
  g.quadraticCurveTo(s * 1.6, 0, s * 1.35, s * 0.28);
  g.quadraticCurveTo(s * 0.3, s * 1.05, -s * 0.9, s * 0.7);
  g.closePath();
  g.fillStyle = palette.base;
  g.fill();
  g.lineWidth = 1.6;
  g.strokeStyle = palette.dark;
  g.stroke();
  g.beginPath();
  g.ellipse(s * 0.1, 0, s * 0.55, s * 0.28, 0, 0, TAU);
  g.fillStyle = palette.pattern;
  g.globalAlpha = 0.7;
  g.fill();
  g.globalAlpha = 1;
  if (strike > 0.05) {
    g.beginPath();
    g.moveTo(s * 1.35, 0);
    g.lineTo(s * 0.7, -s * 0.3 * strike);
    g.lineTo(s * 0.7, s * 0.3 * strike);
    g.closePath();
    g.fillStyle = '#5A0A12';
    g.fill();
  }
}

function drawFace(g: Ctx, s: number, strike: number): void {
  for (const side of [-1, 1]) {
    const ex = s * 0.55;
    const ey = side * s * 0.46;
    g.beginPath();
    g.ellipse(ex, ey, s * 0.2, s * 0.17, 0, 0, TAU);
    g.fillStyle = strike > 0.3 ? '#FFD23F' : '#F7E27A';
    g.fill();
    g.beginPath();
    g.ellipse(ex + s * 0.02, ey, s * 0.05, s * 0.15, 0, 0, TAU);
    g.fillStyle = '#0A0A0A';
    g.fill();
    g.beginPath();
    g.arc(s * 1.22, side * s * 0.1, s * 0.05, 0, TAU);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fill();
  }
}

/** The tongue shoots out in quick bursts and splits into a fork at the tip. */
function drawTongue(g: Ctx, s: number, pose: HeadPose): void {
  const burst = Math.max(0, Math.sin(pose.time * 2.6 + pose.seed * 1.7) - 0.55) / 0.45;
  const out = Math.max(burst, pose.strike);
  if (out <= 0.02) return;
  const len = s * 1.5 * out;
  const start = s * 1.5;
  g.strokeStyle = '#E11D48';
  g.lineWidth = Math.max(1.2, s * 0.09);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(start - s * 0.1, 0);
  g.lineTo(start + len, 0);
  g.moveTo(start + len, 0);
  g.lineTo(start + len + s * 0.3, -s * 0.2);
  g.moveTo(start + len, 0);
  g.lineTo(start + len + s * 0.3, s * 0.2);
  g.stroke();
}
