import { drawText, roundRect, type Rect, motionReduced } from '@halo/game-utils';
import { CONFIG } from './config';
import { drawBall, drawBat, drawStumps } from './icons';
import type { Ball } from './logic/game';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';
const TAU = Math.PI * 2;

function pageFill(g: Ctx, r: Rect, left: boolean): void {
  const { x, y, w, h } = r;
  const fill = g.createLinearGradient(x, 0, x + w, 0);
  fill.addColorStop(left ? 0 : 0.0, left ? '#EFE5CB' : '#FBF4E2');
  fill.addColorStop(left ? 1 : 1, left ? '#FBF4E2' : '#EFE5CB');
  roundRect(g, { x, y, w, h }, 12);
  g.fillStyle = fill;
  g.fill();
}

/** An open hardback: dark cover, page stacks either side of the spine, a soft shadow on the table. */
function drawCover(g: Ctx, at: Rect): void {
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)';
  g.shadowBlur = 26;
  g.shadowOffsetY = 12;
  roundRect(g, { x: at.x - 10, y: at.y - 8, w: at.w + 20, h: at.h + 16 }, 16);
  g.fillStyle = '#5B2A18';
  g.fill();
  g.restore();
  const half = at.w / 2;
  for (let i = 3; i >= 0; i -= 1) {
    g.fillStyle = i ? '#D9CDB0' : 'transparent';
    g.fillRect(at.x + 2 - i * 1.5, at.y + 6 + i * 2, 2, at.h - 12);
  }
  pageFill(g, { x: at.x, y: at.y, w: half - 2, h: at.h }, true);
  pageFill(g, { x: at.x + half + 2, y: at.y, w: half - 2, h: at.h }, false);
  const spine = g.createLinearGradient(at.x + half - 14, 0, at.x + half + 14, 0);
  spine.addColorStop(0, 'rgba(60,40,20,0)');
  spine.addColorStop(0.5, 'rgba(60,40,20,0.35)');
  spine.addColorStop(1, 'rgba(60,40,20,0)');
  g.fillStyle = spine;
  g.fillRect(at.x + half - 14, at.y, 28, at.h);
}

/** Leaves flipping from the right page to the left, each one a little further along. */
function drawFlip(g: Ctx, at: Rect, flip: number): void {
  const half = at.w / 2;
  for (let k = 0; k < 3; k += 1) {
    const t = (flip * 3.2 + k * 0.33) % 1;
    const angle = t * Math.PI;
    const scale = Math.cos(angle);
    g.save();
    g.translate(at.x + half, at.y);
    g.scale(scale, 1);
    g.fillStyle = scale < 0 ? '#EFE5CB' : '#FBF4E2';
    g.globalAlpha = 0.9 - k * 0.2;
    roundRect(g, { x: 0, y: 4, w: half - 2, h: at.h - 8 }, 10);
    g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}

/** Left page decoration: a few pen lines, and a ball that rolls when the book is flipping. */
function drawLeftPage(g: Ctx, at: Rect, flip: number): void {
  g.strokeStyle = 'rgba(59,47,30,0.16)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 7; i += 1) {
    g.beginPath();
    g.moveTo(at.x + 18, at.y + 30 + i * 18);
    g.lineTo(at.x + at.w / 2 - 22, at.y + 30 + i * 18);
    g.stroke();
  }
  drawBall(g, { x: at.x + at.w / 4, y: at.y + at.h * 0.5 + Math.sin(flip * 30) * 6 }, 18);
}

/** The book and the page it falls open on. While flipping, page numbers blur past; then the real one settles. */
export function drawBook(g: Ctx, rect: Rect, page: number | null, flip: number): void {
  const w = Math.min(rect.w - 20, 380);
  const h = Math.min(rect.h * 0.64, 330);
  const at = { x: rect.x + (rect.w - w) / 2, y: rect.y + rect.h - h - 12, w, h };
  drawCover(g, at);
  drawLeftPage(g, at, flip);
  if (flip > 0) drawFlip(g, at, flip);
  const shown = flip > 0 ? 1 + Math.floor((Math.sin(flip * 40) * 0.5 + 0.5) * 198) : page;
  if (shown === null) return;
  g.save();
  g.translate(at.x + w * 0.75, at.y + h / 2);
  g.scale(flip > 0 ? Math.max(0.15, Math.abs(Math.cos(flip * 18))) : 1, 1);
  drawText(
    g,
    String(shown),
    { x: 0, y: 0 },
    { font: `800 ${Math.min(72, h * 0.34)}px ${FONT}`, color: CONFIG.colors.ink },
  );
  g.restore();
}

function burst(g: Ctx, c: { x: number; y: number }, t: number, color: string): void {
  if (motionReduced()) return;
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineWidth = 5 * (1 - t) + 1;
  for (let i = 0; i < 12; i += 1) {
    const a = (TAU / 12) * i;
    const r1 = 30 + t * 40;
    const r2 = r1 + 22 * (1 - t);
    g.beginPath();
    g.moveTo(c.x + Math.cos(a) * r1, c.y + Math.sin(a) * r1);
    g.lineTo(c.x + Math.cos(a) * r2, c.y + Math.sin(a) * r2);
    g.stroke();
  }
}

/**
 * The outcome, shown without words: stumps crashing for OUT, a starburst and the number for fours and
 * sixes, the number alone for singles, and a bare ball for dot balls. `t` runs 0..1 over the display.
 */
export function drawResult(g: Ctx, rect: Rect, ball: Ball | null, remaining: number): void {
  if (!ball || remaining <= 0) return;
  const t = 1 - Math.min(1, remaining);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h * 0.17;
  g.save();
  g.globalAlpha = Math.min(1, remaining * 2);
  if (ball.out) {
    drawStumps(g, { x: cx, y: cy, s: 64 }, { hit: Math.min(1, t * 2.5), color: CONFIG.colors.bad });
  } else if (ball.runs === 0) {
    drawBall(g, { x: cx, y: cy }, 18);
  } else {
    const color = ball.runs >= 4 ? CONFIG.colors.good : CONFIG.colors.gold;
    if (ball.runs >= 4) burst(g, { x: cx, y: cy }, t, color);
    drawBat(g, { x: cx - 62, y: cy, s: 58 }, color, -0.6 + t * 1.2);
    drawText(
      g,
      String(ball.runs),
      { x: cx + 14, y: cy },
      { font: `800 ${40 + ball.runs * 3}px ${FONT}`, color },
    );
  }
  g.restore();
}
