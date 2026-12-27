import { easeOutCubic, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState } from '../logic/game';
export { drawBatter, drawFielders, drawGilli } from './actors';

type Ctx = CanvasRenderingContext2D;

export interface Camera {
  scale: number;
  pitX: number;
  groundY: number;
}

const PIT_X = 70;
const GROUND_FROM_BOTTOM = 130;

export function cameraFor(view: View, state: GameState): Camera {
  const far = (view.width - PIT_X - 24) / CONFIG.farMetres;
  const flying = state.flight ? Math.min(1, state.flightT / state.flight.hangS) : 0;
  const widen =
    state.phase === 'result' || state.phase === 'over'
      ? state.flight
        ? 1
        : 0
      : easeOutCubic(flying);
  return {
    scale: CONFIG.nearScale + (far - CONFIG.nearScale) * widen,
    pitX: PIT_X,
    groundY: view.bottom - GROUND_FROM_BOTTOM,
  };
}

function drawStoneAndPit(ctx: Ctx, cam: Camera): void {
  const sx = cam.pitX + 6;
  const sy = cam.groundY;

  // Earth trench / pit
  ctx.fillStyle = '#22150A';
  ctx.beginPath();
  ctx.ellipse(cam.pitX - 6, sy + 5, 24, 7, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Stone drop shadow
  ctx.fillStyle = 'rgba(15, 8, 4, 0.55)';
  ctx.beginPath();
  ctx.ellipse(sx + 2, sy + 1, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // The 3D Sandstone Fulcrum
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(sx - 14, sy);
  ctx.lineTo(sx - 10, sy - 14);
  ctx.lineTo(sx + 4, sy - 17);
  ctx.lineTo(sx + 14, sy - 7);
  ctx.lineTo(sx + 12, sy);
  ctx.closePath();
  ctx.fill();

  const topGrad = ctx.createLinearGradient(sx - 10, sy - 17, sx + 4, sy);
  topGrad.addColorStop(0, '#CBD5E1');
  topGrad.addColorStop(0.5, '#94A3B8');
  topGrad.addColorStop(1, '#64748B');
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(sx - 10, sy - 14);
  ctx.lineTo(sx + 4, sy - 17);
  ctx.lineTo(sx + 14, sy - 7);
  ctx.lineTo(sx - 1, sy - 6);
  ctx.closePath();
  ctx.fill();
}

function drawHorizonFoliage(ctx: Ctx, width: number, gy: number): void {
  ctx.fillStyle = '#1C3120';
  for (let x = 0; x < width + 40; x += 32) {
    ctx.beginPath();
    ctx.arc(x, gy, 16, Math.PI, 0);
    ctx.fill();
  }
}

export function drawSky(ctx: Ctx, view: View, cam: Camera): void {
  const sky = ctx.createLinearGradient(0, 0, 0, cam.groundY);
  sky.addColorStop(0, '#0F264A');
  sky.addColorStop(0.55, '#C2652B');
  sky.addColorStop(1, '#FBBF24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.width, cam.groundY);

  // Distant glowing sun
  ctx.fillStyle = 'rgba(255, 235, 175, 0.45)';
  ctx.beginPath();
  ctx.arc(view.width * 0.72, cam.groundY * 0.35, 34, 0, Math.PI * 2);
  ctx.fill();

  drawHorizonFoliage(ctx, view.width, cam.groundY);

  // Grass strip & clay ground
  ctx.fillStyle = CONFIG.colors.grass;
  ctx.fillRect(0, cam.groundY, view.width, 8);
  ctx.fillStyle = CONFIG.colors.ground;
  ctx.fillRect(0, cam.groundY + 8, view.width, view.height - cam.groundY);

  drawStoneAndPit(ctx, cam);
}

export function drawDistanceMarks(ctx: Ctx, cam: Camera): void {
  if (cam.scale > 30) return;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.font = '700 11px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let m = 10; m <= CONFIG.farMetres; m += 10) {
    const x = cam.pitX + m * cam.scale;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(x - 0.5, cam.groundY + 8, 1, 14);
    ctx.fillStyle = CONFIG.colors.text;
    ctx.fillText(`${m}m`, x, cam.groundY + 36);
  }
}

export function drawHitBand(ctx: Ctx, cam: Camera): void {
  const y = cam.groundY - CONFIG.hitHeight * cam.scale;
  const bx = cam.pitX - 45;
  const bw = 120;

  // Golden translucent corridor
  ctx.fillStyle = 'rgba(255, 200, 87, 0.22)';
  ctx.beginPath();
  ctx.roundRect(bx, y - 9, bw, 18, 4);
  ctx.fill();

  // Neon boundary lines
  ctx.strokeStyle = '#FFC857';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(bx, y);
  ctx.lineTo(bx + bw, y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Reticle brackets on ends
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx + 8, y - 8);
  ctx.lineTo(bx, y - 8);
  ctx.lineTo(bx, y + 8);
  ctx.lineTo(bx + 8, y + 8);
  ctx.moveTo(bx + bw - 8, y - 8);
  ctx.lineTo(bx + bw, y - 8);
  ctx.lineTo(bx + bw, y + 8);
  ctx.lineTo(bx + bw - 8, y + 8);
  ctx.stroke();
}
