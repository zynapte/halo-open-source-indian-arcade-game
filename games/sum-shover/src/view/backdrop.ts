const ORBS = [
  { x: 0.15, y: 0.2, r: 0.7, rgb: '245,158,11', speed: 0.12, phase: 0 },
  { x: 0.85, y: 0.55, r: 0.7, rgb: '6,182,212', speed: 0.09, phase: 2 },
  { x: 0.35, y: 0.95, r: 0.6, rgb: '139,92,246', speed: 0.1, phase: 4 },
] as const;

const DOT_GAP = 30;

/** Full-bleed background: gradient, drifting colour glows, a faint dot grid and a vignette. */
export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  size: { w: number; h: number },
  time: number,
): void {
  const { w, h } = size;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#111B33');
  bg.addColorStop(1, '#060A16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (const o of ORBS) {
    const cx = w * (o.x + Math.sin(time * o.speed + o.phase) * 0.1);
    const cy = h * (o.y + Math.cos(time * o.speed * 1.3 + o.phase) * 0.05);
    const r = Math.max(w, h) * o.r;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, `rgba(${o.rgb},0.15)`);
    glow.addColorStop(1, `rgba(${o.rgb},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = DOT_GAP / 2; y < h; y += DOT_GAP) {
    for (let x = DOT_GAP / 2; x < w; x += DOT_GAP) ctx.fillRect(x, y, 1.5, 1.5);
  }

  const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}
