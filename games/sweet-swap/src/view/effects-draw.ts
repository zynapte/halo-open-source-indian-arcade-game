import type { Beam, Bolt, Glint, Piece, Popup, Ring } from './effects-types';

type Ctx = CanvasRenderingContext2D;

const easeOutBack = (t: number): number => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export interface GlowLists {
  rings: Ring[];
  beams: Beam[];
  bolts: Bolt[];
  glints: Glint[];
}

export function drawGlow(g: Ctx, lists: GlowLists): void {
  for (const r of lists.rings) {
    const t = r.age / r.max;
    g.globalAlpha = (1 - t) * 0.8;
    g.strokeStyle = r.color;
    g.lineWidth = 5 * (1 - t) + 1;
    const reach = r.radius * (0.3 + t * 1.2);
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(r.x, r.y - reach);
    g.lineTo(r.x + reach, r.y);
    g.lineTo(r.x, r.y + reach);
    g.lineTo(r.x - reach, r.y);
    g.closePath();
    g.stroke();
  }
  for (const b of lists.beams) {
    const t = b.age / b.max;
    g.globalAlpha = 1 - t;
    g.strokeStyle = b.color;
    g.lineCap = 'round';
    g.lineWidth = b.width * (1 - t * 0.6);
    g.shadowColor = b.color;
    g.shadowBlur = 18;
    g.beginPath();
    g.moveTo(b.from.x, b.from.y);
    g.lineTo(b.to.x, b.to.y);
    g.stroke();
  }
  g.shadowBlur = 0;
  drawBolts(g, lists.bolts);
  drawGlints(g, lists.glints);
  g.globalAlpha = 1;
}

function drawBolts(g: Ctx, bolts: Bolt[]): void {
  for (const b of bolts) {
    g.globalAlpha = (1 - b.age / b.max) * (0.6 + Math.random() * 0.4);
    g.strokeStyle = b.color;
    g.lineWidth = 3;
    g.beginPath();
    b.path.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.stroke();
  }
}

function drawGlints(g: Ctx, glints: Glint[]): void {
  for (const s of glints) {
    const t = s.age / s.max;
    const len = s.size * Math.sin(t * Math.PI);
    g.globalAlpha = 1 - t * 0.4;
    g.strokeStyle = s.color;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(s.x - len, s.y);
    g.lineTo(s.x + len, s.y);
    g.moveTo(s.x, s.y - len);
    g.lineTo(s.x, s.y + len);
    g.stroke();
  }
}

export function drawPieces(g: Ctx, pieces: Piece[]): void {
  for (const p of pieces) {
    g.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    g.fillStyle = p.color;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.beginPath();
    if (p.shard) {
      g.moveTo(0, -p.size);
      g.lineTo(p.size * 0.9, p.size * 0.7);
      g.lineTo(-p.size * 0.9, p.size * 0.7);
      g.closePath();
    } else {
      g.rect(-p.size * 0.8, -p.size * 0.8, p.size * 1.6, p.size * 1.6);
    }
    g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}

export function drawPopups(g: Ctx, popups: Popup[]): void {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const p of popups) {
    const t = p.age / p.max;
    const pop = easeOutBack(Math.min(1, p.age / 220));
    g.save();
    g.translate(p.x, p.y - t * 44);
    g.scale(pop, pop);
    g.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    g.font = `800 ${p.size}px "Space Grotesk", system-ui, sans-serif`;
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(20,8,40,0.85)';
    g.strokeText(p.text, 0, 0);
    g.fillStyle = p.color;
    g.fillText(p.text, 0, 0);
    g.restore();
  }
  g.globalAlpha = 1;
}
