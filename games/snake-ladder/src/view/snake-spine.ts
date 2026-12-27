export interface Pt {
  x: number;
  y: number;
}

/** A sampled snake: centre points, unit tangents (head toward tail) and half-widths. */
export interface Spine {
  pts: Pt[];
  tan: Pt[];
  half: number[];
}

const SAMPLES = 40;
const TAU = Math.PI * 2;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Half-width along the body: thick just behind the head, tapering to a fine tail. */
export function halfWidth(t: number, max: number): number {
  const neck = 0.72 + 0.28 * smooth(0, 0.18, t);
  return max * neck * Math.pow(1 - t, 0.75) + max * 0.04;
}

export interface SpineInput {
  head: Pt;
  tail: Pt;
  /** Cell size in px; sets thickness and wave size. */
  cell: number;
  /** Seconds; the wave travels down the body over time. */
  time: number;
  /** Per-snake offset so no two snakes move in step. */
  phase: number;
}

/** A sinuous centre line from head to tail, with a wave that rolls toward the tail. */
export function buildSpine(input: SpineInput): Spine {
  const { head, tail, cell, time, phase } = input;
  const dx = tail.x - head.x;
  const dy = tail.y - head.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const waves = Math.max(1.1, len / (cell * 3.4));
  const pts: Pt[] = [];
  for (let i = 0; i <= SAMPLES; i += 1) {
    const t = i / SAMPLES;
    // Zero at both ends so the head and tail sit exactly on their squares.
    const envelope = smooth(0, 0.2, t) * (1 - 0.35 * t) * (1 - smooth(0.8, 1, t));
    const wave = Math.sin(t * waves * TAU - time * 0.9 + phase) * cell * 0.17 * envelope;
    pts.push({ x: head.x + dx * t + nx * wave, y: head.y + dy * t + ny * wave });
  }
  return { pts, tan: tangents(pts), half: pts.map((_, i) => halfWidth(i / SAMPLES, cell * 0.2)) };
}

function tangents(pts: Pt[]): Pt[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)] ?? p;
    const b = pts[Math.min(pts.length - 1, i + 1)] ?? p;
    const len = Math.max(0.0001, Math.hypot(b.x - a.x, b.y - a.y));
    return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  });
}

/** Left and right edge points of the body, for filling and stroking. */
export function edges(spine: Spine, scale = 1): { left: Pt[]; right: Pt[] } {
  const left: Pt[] = [];
  const right: Pt[] = [];
  spine.pts.forEach((p, i) => {
    const t = spine.tan[i] ?? { x: 1, y: 0 };
    const w = (spine.half[i] ?? 0) * scale;
    left.push({ x: p.x - t.y * w, y: p.y + t.x * w });
    right.push({ x: p.x + t.y * w, y: p.y - t.x * w });
  });
  return { left, right };
}
