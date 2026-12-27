import type { Point } from '@halo/game-utils';
import { CONFIG } from '../config';
import { inReach } from '../logic/raider';
import type { Defender, GameState } from '../logic/types';
import { toScreen, type Scale } from './court';

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const TOP = -Math.PI / 2;

const teamColor = (state: GameState, role: 'raider' | 'defender'): string => {
  const youRaid = state.role === 'raid';
  const yours = role === 'raider' ? youRaid : !youRaid;
  return yours ? CONFIG.colors.you : CONFIG.colors.cpu;
};

function disc(ctx: Ctx, at: Point, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, TAU);
  ctx.fill();
}

function ring(
  ctx: Ctx,
  at: Point,
  r: number,
  look: { color: string; width: number; part?: number },
): void {
  ctx.strokeStyle = look.color;
  ctx.lineWidth = look.width;
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, TOP, TOP + (look.part ?? 1) * TAU);
  ctx.stroke();
}

/** A defender: team colour with his number, grey when touched out, and a red ring that closes as he grips. */
export function drawDefender(ctx: Ctx, s: Scale, state: GameState, d: Defender): void {
  const at = toScreen(s, d);
  const r = CONFIG.defenderRadius * s.k;
  const yours = state.role === 'defend';
  if (d.mode === 'charge') ring(ctx, at, r + 3, { color: 'rgba(255,255,255,0.7)', width: 2 });
  disc(ctx, at, r, d.out ? CONFIG.colors.out : teamColor(state, 'defender'));
  ctx.fillStyle = d.out ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.55)';
  ctx.font = `700 ${Math.round(r * 1.05)}px "Space Grotesk", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(d.id), at.x, at.y + 1);
  if (yours && !d.out && d.mode === 'hold' && d.ms >= CONFIG.reactionMs)
    ring(ctx, at, r + 3, { color: 'rgba(255,255,255,0.35)', width: 1.5 });
  if (d.out || d.grip <= 0) return;
  const part = Math.min(1, d.grip / CONFIG.gripMs);
  ring(ctx, at, r + 4, { color: CONFIG.colors.bad, width: 3, part });
}

/** The raider, with the reach of the hand: it turns green when a defender is close enough to touch. */
export function drawRaider(ctx: Ctx, s: Scale, state: GameState): void {
  const at = toScreen(s, state.raider);
  if (state.phase === 'raid') {
    const live = inReach(state).length > 0;
    ctx.setLineDash([3, 5]);
    ring(ctx, at, CONFIG.reach * s.k, {
      color: live ? CONFIG.colors.good : 'rgba(255,255,255,0.28)',
      width: live ? 2 : 1,
    });
    ctx.setLineDash([]);
  }
  const base = teamColor(state, 'raider');
  disc(ctx, at, CONFIG.raiderRadius * s.k + 2, 'rgba(255,255,255,0.9)');
  disc(ctx, at, CONFIG.raiderRadius * s.k, state.held ? CONFIG.colors.bad : base);
}

/** The thumb stick while you steer the raider. */
export function drawStick(ctx: Ctx, from: Point, to: Point): void {
  const reach = CONFIG.stickRadius;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const k = Math.min(1, reach / len);
  ctx.globalAlpha = 0.5;
  ring(ctx, from, reach, { color: '#FFFFFF', width: 2 });
  disc(ctx, { x: from.x + dx * k, y: from.y + dy * k }, 14, '#FFFFFF');
  ctx.globalAlpha = 1;
}
