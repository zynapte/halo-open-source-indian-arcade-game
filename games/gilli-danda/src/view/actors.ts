import type { GameState } from '../logic/game';
import { flightAt, heightAt } from '../logic/physics';
import type { Camera } from './scene';

type Ctx = CanvasRenderingContext2D;

function drawBatterDanda(ctx: Ctx, x: number, gy: number, swung: number): void {
  const angle = (24 - 115 * swung) * (Math.PI / 180);
  ctx.translate(x + 10, gy - 50);
  ctx.rotate(-angle);

  const grad = ctx.createLinearGradient(0, -4, 0, 4);
  grad.addColorStop(0, '#F5D0A1');
  grad.addColorStop(0.5, '#C68A4C');
  grad.addColorStop(1, '#8C5627');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(0, -3.5, 48, 7, 3);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  for (let i = 2; i < 16; i += 3.5) {
    ctx.fillRect(i, -3.5, 1.8, 7);
  }
}

export function drawBatter(ctx: Ctx, cam: Camera, state: GameState): void {
  const x = cam.pitX - 34;
  const gy = cam.groundY;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 5, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, gy, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(x - 9, gy - 36, 7, 36);
  ctx.fillRect(x + 2, gy - 36, 7, 36);

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(x - 11, gy - 64, 22, 30, 4);
  ctx.fill();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(x, gy - 74, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E11D48';
  ctx.fillRect(x - 9, gy - 82, 18, 6);

  const swung =
    state.phase === 'flight' || state.phase === 'result'
      ? Math.min(1, state.flightT / 0.18 + 0.25)
      : 0;
  drawBatterDanda(ctx, x, gy, swung);
  ctx.restore();
}

function drawGilliBody(ctx: Ctx): void {
  const g = ctx.createLinearGradient(0, -4, 0, 4);
  g.addColorStop(0, '#FDE3BE');
  g.addColorStop(0.4, '#D9A066');
  g.addColorStop(1, '#8B5324');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#5B3310';
  ctx.lineWidth = 0.8;

  ctx.beginPath();
  ctx.moveTo(-12, 0); // Left tapered tip
  ctx.lineTo(-6, -4.5);
  ctx.lineTo(6, -4.5);
  ctx.lineTo(12, 0); // Right tapered tip
  ctx.lineTo(6, 4.5);
  ctx.lineTo(-6, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center wood ring mark
  ctx.strokeStyle = 'rgba(91, 51, 16, 0.4)';
  ctx.beginPath();
  ctx.moveTo(0, -4.5);
  ctx.lineTo(0, 4.5);
  ctx.stroke();
}

export function drawGilli(ctx: Ctx, cam: Camera, state: GameState): void {
  const base = { x: cam.pitX, y: cam.groundY };
  let at = { x: base.x + 12, y: base.y - 12 };
  let angle = -0.48; // Tilted resting angle on the stone!

  if (state.phase === 'air') {
    at = { x: base.x + 16, y: base.y - heightAt(state.vy0, state.airT) * cam.scale - 8 };
    angle = state.airT * 16;
  } else if (state.flight && (state.phase === 'flight' || state.phase === 'result')) {
    const p = flightAt(state.flight, state.phase === 'flight' ? state.flightT : state.flight.hangS);
    at = { x: base.x + p.x * cam.scale, y: base.y - p.y * cam.scale - 8 };
    angle = state.flightT * 22;
  }

  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(angle);
  drawGilliBody(ctx);
  ctx.restore();
}

export function drawFielders(ctx: Ctx, cam: Camera, state: GameState): void {
  if (cam.scale > 40) return;
  state.fielders.forEach((d) => {
    const fx = cam.pitX + d * cam.scale;
    const fy = cam.groundY;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(fx - 4, fy - 22, 3, 22);
    ctx.fillRect(fx + 1, fy - 22, 3, 22);
    ctx.fillStyle = '#DC2626'; // Red jersey
    ctx.fillRect(fx - 5, fy - 36, 10, 16);
    ctx.fillStyle = '#FCD34D'; // Face
    ctx.beginPath();
    ctx.arc(fx, fy - 41, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}
