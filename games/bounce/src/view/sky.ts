import type { View } from '@halo/game-utils';

type Ctx = CanvasRenderingContext2D;

interface Stop {
  at: number;
  top: [number, number, number];
  bottom: [number, number, number];
}

/** Sky colours by altitude: day, sunset, then space. */
const STOPS: readonly Stop[] = [
  { at: 0, top: [37, 99, 235], bottom: [147, 197, 253] },
  { at: 900, top: [124, 58, 237], bottom: [251, 146, 60] },
  { at: 2200, top: [11, 16, 38], bottom: [49, 46, 129] },
];

const STARS = 60;
const CLOUDS = 9;
const TAU = Math.PI * 2;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const rgb = (c: number[]): string => `rgb(${c.map(Math.round).join(',')})`;

function colorsAt(alt: number): { top: string; bottom: string; space: number } {
  const i = STOPS.findIndex((s, n) => alt < s.at || n === STOPS.length - 1);
  const hi = STOPS[Math.max(1, i)] as Stop;
  const lo = STOPS[Math.max(0, Math.max(1, i) - 1)] as Stop;
  const t = Math.max(0, Math.min(1, (alt - lo.at) / (hi.at - lo.at)));
  const blend = (a: number[], b: number[]): number[] => a.map((v, n) => mix(v, b[n] ?? v, t));
  return {
    top: rgb(blend(lo.top, hi.top)),
    bottom: rgb(blend(lo.bottom, hi.bottom)),
    space: Math.max(0, Math.min(1, (alt - 900) / 1300)),
  };
}

/** Cheap repeatable pseudo-random in 0..1 from an integer. */
const hash = (n: number): number => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function drawStars(g: Ctx, view: View, space: number, time: number): void {
  if (space <= 0) return;
  g.fillStyle = '#FFFFFF';
  for (let i = 0; i < STARS; i += 1) {
    g.globalAlpha = space * (0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i)));
    g.beginPath();
    g.arc(hash(i) * view.width, hash(i + 99) * view.height, 0.7 + hash(i + 7) * 1.3, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
}

function drawClouds(g: Ctx, view: View, camY: number, fade: number): void {
  if (fade <= 0) return;
  g.fillStyle = `rgba(255,255,255,${0.5 * fade})`;
  for (let i = 0; i < CLOUDS; i += 1) {
    const span = view.height + 160;
    const y = ((((hash(i + 3) * span - camY * (1.2 + hash(i) * 0.8)) % span) + span) % span) - 80;
    const x = hash(i + 40) * view.width;
    const w = 50 + hash(i + 11) * 50;
    g.beginPath();
    for (const [dx, dy, rx, ry] of [
      [0, 0, w, w * 0.32],
      [w * 0.45, -w * 0.12, w * 0.55, w * 0.28],
      [-w * 0.45, -w * 0.06, w * 0.5, w * 0.26],
    ] as const) {
      g.moveTo(x + dx + rx, y + dy);
      g.ellipse(x + dx, y + dy, rx, ry, 0, 0, TAU);
    }
    g.fill();
  }
}

/** Gradient sky that deepens with altitude, with parallax clouds low down and stars high up. */
export function drawSky(g: Ctx, view: View, altitude: number, time: number): void {
  const c = colorsAt(altitude);
  const grad = g.createLinearGradient(0, 0, 0, view.height);
  grad.addColorStop(0, c.top);
  grad.addColorStop(1, c.bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, view.width, view.height);
  drawStars(g, view, c.space, time);
  drawClouds(g, view, altitude, 1 - c.space);
}
