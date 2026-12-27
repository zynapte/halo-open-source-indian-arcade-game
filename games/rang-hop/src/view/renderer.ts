import { COLORS, CONFIG } from '../config';
import type { DashState, Obstacle } from '../logic/types';
import type { ParticleSystem } from './particles';

const TWO_PI = Math.PI * 2;
const HALF_PI = Math.PI / 2;

interface RingGeom {
  cx: number;
  cy: number;
  r: number;
  thick: number;
  angle: number;
  offset: number;
}

function drawRing(g: CanvasRenderingContext2D, geom: RingGeom): void {
  g.lineWidth = geom.thick;
  g.lineCap = 'butt';
  for (let i = 0; i < 4; i++) {
    const start = geom.angle + i * HALF_PI;
    const end = start + HALF_PI;
    const color = COLORS[(i + geom.offset) % 4]!;
    g.strokeStyle = color;
    g.beginPath();
    g.arc(geom.cx, geom.cy, geom.r, start, end);
    g.stroke();
  }
}

function drawCross(g: CanvasRenderingContext2D, o: Obstacle): void {
  g.save();
  g.translate(o.x, o.y);
  g.rotate(o.angle);
  g.lineWidth = o.thickness;
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const angle = i * HALF_PI;
    const color = COLORS[(i + o.colorOffset) % 4]!;
    g.strokeStyle = color;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(angle) * o.radius, Math.sin(angle) * o.radius);
    g.stroke();
  }
  g.restore();
}

function drawBars(g: CanvasRenderingContext2D, o: Obstacle): void {
  const segW = o.radius / 2;
  const startX = o.x + (o.barOffset ?? 0) - 2 * segW;
  const barH = o.thickness;
  for (let i = 0; i < 4; i++) {
    const left = startX + i * segW;
    const color = COLORS[(i + o.colorOffset) % 4]!;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(left, o.y - barH / 2, segW - 2, barH, 4);
    g.fill();
  }
}

function drawStar(g: CanvasRenderingContext2D, cx: number, cy: number, timeMs: number): void {
  const pulse = 1 + Math.sin(timeMs * 0.006) * 0.12;
  const r = CONFIG.starRadius * pulse;
  g.save();
  g.translate(cx, cy);
  g.fillStyle = '#FDE047';
  g.shadowColor = '#FDE047';
  g.shadowBlur = 10;
  g.beginPath();
  for (let i = 0; i < 5; i++) {
    const aOut = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const aIn = aOut + Math.PI / 5;
    g.lineTo(Math.cos(aOut) * r, Math.sin(aOut) * r);
    g.lineTo(Math.cos(aIn) * (r * 0.45), Math.sin(aIn) * (r * 0.45));
  }
  g.closePath();
  g.fill();
  g.restore();
}

function drawSwitcher(g: CanvasRenderingContext2D, cx: number, cy: number, timeMs: number): void {
  const angle = timeMs * 0.003;
  const r = CONFIG.switcherRadius;
  g.save();
  g.translate(cx, cy);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = COLORS[i]!;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, r, angle + i * HALF_PI, angle + (i + 1) * HALF_PI);
    g.closePath();
    g.fill();
  }
  g.restore();
}

function drawObstacle(g: CanvasRenderingContext2D, o: Obstacle, timeMs: number): void {
  if (o.type === 'single-ring') {
    drawRing(g, {
      cx: o.x,
      cy: o.y,
      r: o.radius,
      thick: o.thickness,
      angle: o.angle,
      offset: o.colorOffset,
    });
  } else if (o.type === 'double-ring') {
    drawRing(g, {
      cx: o.x,
      cy: o.y,
      r: o.radius,
      thick: o.thickness,
      angle: o.angle,
      offset: o.colorOffset,
    });
    drawRing(g, {
      cx: o.x,
      cy: o.y,
      r: o.radius * 0.72,
      thick: o.thickness * 0.85,
      angle: -o.angle,
      offset: (o.colorOffset + 1) % 4,
    });
  } else if (o.type === 'cross') {
    drawCross(g, o);
  } else if (o.type === 'bars') {
    drawBars(g, o);
  }

  if (o.hasStar && !o.passedStar) drawStar(g, o.x, o.y, timeMs);
  if (o.hasSwitcher && !o.passedSwitcher) drawSwitcher(g, o.x, o.switcherY, timeMs);
}

function drawPlayer(g: CanvasRenderingContext2D, state: DashState): void {
  if (!state.player.alive) return;
  const pColor = COLORS[state.player.color]!;
  g.save();
  g.fillStyle = pColor;
  g.shadowColor = pColor;
  g.shadowBlur = 12;
  g.beginPath();
  g.arc(state.player.x, state.player.y, CONFIG.playerRadius, 0, TWO_PI);
  g.fill();
  g.restore();
}

export interface RenderContext {
  view: { width: number; height: number; top: number; bottom: number };
  timeMs: number;
}

export function renderDash(
  g: CanvasRenderingContext2D,
  state: DashState,
  particles: ParticleSystem,
  ctx: RenderContext,
): void {
  g.fillStyle = '#070B14';
  g.fillRect(0, 0, ctx.view.width, ctx.view.height);

  const scale = ctx.view.width / CONFIG.worldWidth;
  g.save();
  g.scale(scale, scale);
  g.translate(0, -state.cameraY);

  for (const o of state.obstacles) {
    drawObstacle(g, o, ctx.timeMs);
  }

  particles.draw(g);
  drawPlayer(g, state);
  g.restore();

  drawHUD(g, state, ctx.view);
}

function drawHUD(
  g: CanvasRenderingContext2D,
  state: DashState,
  view: { width: number; height: number; top: number; bottom: number },
): void {
  g.save();
  g.fillStyle = '#FFFFFF';
  g.font = 'bold 24px "Space Grotesk", sans-serif';
  g.textAlign = 'left';
  g.fillText(`${state.score}`, 20, view.top + 28);

  g.font = 'bold 16px "Space Grotesk", sans-serif';
  g.textAlign = 'right';
  g.fillStyle = '#FDE047';
  g.fillText(`★ ${state.starsCollected}`, view.width - 20, view.top + 26);

  if (!state.hasStarted) {
    g.textAlign = 'center';
    g.font = 'bold 18px "Space Grotesk", sans-serif';
    g.fillStyle = '#FFFFFF';
    g.fillText('TAP OR PRESS SPACE TO DASH', view.width / 2, view.height * 0.65);
    g.font = '13px "Inter", sans-serif';
    g.fillStyle = '#94A3B8';
    g.fillText(
      'Pass only through segments matching your color',
      view.width / 2,
      view.height * 0.69,
    );
  }
  g.restore();
}
