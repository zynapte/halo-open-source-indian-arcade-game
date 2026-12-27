const TAU = Math.PI * 2;

/** Regular polygon with `n` corners, first corner pointing up. */
export function polygonPath(g: CanvasRenderingContext2D, n: number, r: number): void {
  g.beginPath();
  for (let i = 0; i < n; i += 1) {
    const a = (TAU / n) * i - Math.PI / 2;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
}

/** Path of candy shape `kind` (pentagon, squircle, diamond, triangle, hexagon, star) centred on the origin. */
export function candyPath(g: CanvasRenderingContext2D, kind: number, r: number): void {
  g.beginPath();
  if (kind === 0) {
    polygonPath(g, 5, r * 1.12);
  } else if (kind === 1) {
    g.roundRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8, r * 0.42);
  } else if (kind === 2) {
    g.moveTo(0, -r * 1.1);
    g.lineTo(r * 1.0, 0);
    g.lineTo(0, r * 1.1);
    g.lineTo(-r * 1.0, 0);
    g.closePath();
  } else if (kind === 3) {
    g.moveTo(0, -r * 1.05);
    g.lineTo(r * 1.05, r * 0.85);
    g.lineTo(-r * 1.05, r * 0.85);
    g.closePath();
  } else if (kind === 4) {
    for (let i = 0; i < 6; i += 1) {
      const a = (TAU / 6) * i - Math.PI / 2;
      g.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
    }
    g.closePath();
  } else {
    for (let i = 0; i < 10; i += 1) {
      const a = (TAU / 10) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 1.15 : r * 0.55;
      g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    g.closePath();
  }
}

/** Lighten (amount > 0) or darken (< 0) a #RRGGBB colour. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number): number => {
    const v = (n >> shift) & 255;
    return Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount));
  };
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
