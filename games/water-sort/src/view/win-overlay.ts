import { drawText, roundRect, type Rect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { easeOutBack, smoothstep } from './ease';
import { drawIcon, FONT } from './hud-kit';
import type { HudModel } from './hud';

type Ctx = CanvasRenderingContext2D;

function drawCard(g: Ctx, card: Rect): void {
  roundRect(g, card, 16);
  const bg = g.createLinearGradient(0, card.y, 0, card.y + card.h);
  bg.addColorStop(0, 'rgba(51,65,85,0.95)');
  bg.addColorStop(1, 'rgba(15,23,42,0.97)');
  g.fillStyle = bg;
  g.fill();

  const glow = g.createRadialGradient(0, card.y + 52, 4, 0, card.y + 52, 60);
  glow.addColorStop(0, 'rgba(52,211,153,0.4)');
  glow.addColorStop(1, 'rgba(52,211,153,0)');
  g.fillStyle = glow;
  g.fillRect(-70, card.y - 10, 140, 130);
  drawIcon(g, 'check', { x: 0, y: card.y + 52 }, { size: 52, color: '#34D399' });
}

function drawCardText(g: Ctx, card: Rect, model: HudModel): void {
  const line = (text: string, dy: number, font: string, color: string): void =>
    drawText(g, text, { x: 0, y: card.y + dy }, { font: `${font} ${FONT}`, color });
  line('Puzzle solved', 110, '800 24px', CONFIG.colors.text);
  line(`Level ${model.level} in ${model.moves} moves`, 140, '600 15px', CONFIG.colors.textMuted);
  line(`Score ${model.score}`, 168, '800 16px', CONFIG.colors.gold);
  g.globalAlpha *= 0.55 + 0.45 * Math.sin(model.time * 4);
  line('Tap to continue', 202, '700 13px', CONFIG.colors.accent);
}

export function drawWinOverlay(g: Ctx, viewRect: Rect, model: HudModel): void {
  const fade = smoothstep(model.winT / 0.35);
  const pop = easeOutBack(Math.min(1, model.winT / 0.55));
  g.save();
  g.fillStyle = `rgba(8, 12, 28, ${0.78 * fade})`;
  g.fillRect(viewRect.x, viewRect.y, viewRect.w, viewRect.h);

  const cardW = Math.min(300, viewRect.w - 48);
  const cardH = 230;
  g.translate(viewRect.x + viewRect.w / 2, viewRect.y + viewRect.h / 2);
  g.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
  g.globalAlpha = fade;
  const card: Rect = { x: -cardW / 2, y: -cardH / 2, w: cardW, h: cardH };
  drawCard(g, card);
  drawCardText(g, card, model);
  g.restore();
}
