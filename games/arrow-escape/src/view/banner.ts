import { FONTS, PALETTE } from '../config';
import type { BoardLayout } from './layout';

export interface BannerOpts {
  readonly board: BoardLayout;
  readonly title: string;
  readonly subtitle: string | null;
  readonly time: number;
}

function drawBannerBackdropGlow(
  g: CanvasRenderingContext2D,
  pos: { cx: number; cy: number; w: number },
  isVictory: boolean,
  time: number,
): void {
  const pulse = 0.88 + 0.12 * Math.sin(time * 3.5);
  const glowR = pos.w * 0.72 * pulse;
  const glow = g.createRadialGradient(pos.cx, pos.cy, 8, pos.cx, pos.cy, glowR);
  const rgb = isVictory ? '251, 191, 36' : '244, 63, 94';
  glow.addColorStop(0, `rgba(${rgb}, 0.26)`);
  glow.addColorStop(0.5, `rgba(${rgb}, 0.07)`);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(pos.cx, pos.cy, glowR, 0, Math.PI * 2);
  g.fill();
}

function drawBannerCard(
  g: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  isVictory: boolean,
): void {
  // Heavy ambient shadow
  g.beginPath();
  g.roundRect(rect.x, rect.y + 6, rect.w, rect.h, 20);
  g.fillStyle = 'rgba(0, 0, 0, 0.62)';
  g.fill();

  // Glass card body with rich obsidian gradient
  g.beginPath();
  g.roundRect(rect.x, rect.y, rect.w, rect.h, 20);
  const bg = g.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  bg.addColorStop(0, 'rgba(23, 32, 54, 0.94)');
  bg.addColorStop(1, 'rgba(10, 15, 29, 0.97)');
  g.fillStyle = bg;
  g.fill();

  // Specular rim stroke
  const stroke = g.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  stroke.addColorStop(0, isVictory ? 'rgba(251, 191, 36, 0.65)' : 'rgba(244, 63, 94, 0.65)');
  stroke.addColorStop(0.4, 'rgba(255, 255, 255, 0.22)');
  stroke.addColorStop(1, 'rgba(255, 255, 255, 0.06)');
  g.strokeStyle = stroke;
  g.lineWidth = 1.5;
  g.stroke();
}

function drawBannerBadges(
  g: CanvasRenderingContext2D,
  pos: { cx: number; y: number; w: number },
  isVictory: boolean,
  subtitle: string | null,
): void {
  const { cx, y, w } = pos;
  // Top floating tag pill
  const tagText = isVictory ? '✨ ROOM CLEARED' : '⚠ ATTEMPT FAILED';
  const tagColor = isVictory ? PALETTE.hintGold : PALETTE.danger;
  g.font = `800 10px ${FONTS.display}`;
  const tagW = g.measureText(tagText).width + 20;
  g.beginPath();
  g.roundRect(cx - tagW / 2, y + 16, tagW, 20, 10);
  g.fillStyle = isVictory ? 'rgba(251, 191, 36, 0.15)' : 'rgba(244, 63, 94, 0.15)';
  g.fill();
  g.strokeStyle = isVictory ? 'rgba(251, 191, 36, 0.5)' : 'rgba(244, 63, 94, 0.5)';
  g.lineWidth = 1;
  g.stroke();

  g.fillStyle = tagColor;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(tagText, cx, y + 26);

  if (subtitle) {
    // Bottom bonus capsule
    const subW = Math.min(w - 36, g.measureText(subtitle).width + 28);
    g.beginPath();
    g.roundRect(cx - subW / 2, y + 74, subW, 24, 12);
    g.fillStyle = isVictory ? 'rgba(52, 211, 153, 0.18)' : 'rgba(255, 255, 255, 0.08)';
    g.fill();
    g.strokeStyle = isVictory ? 'rgba(52, 211, 153, 0.5)' : 'rgba(255, 255, 255, 0.15)';
    g.lineWidth = 1;
    g.stroke();

    g.fillStyle = isVictory ? '#34D399' : PALETTE.textMuted;
    g.font = `700 13px ${FONTS.body}`;
    g.fillText(subtitle, cx, y + 86);
  }
}

export function drawBannerOverlay(g: CanvasRenderingContext2D, opts: BannerOpts): void {
  const { board, title, subtitle, time } = opts;
  const isVictory = !title.toLowerCase().includes('over') && !title.toLowerCase().includes('fail');
  const w = Math.min(board.boardW - 20, 300);
  const h = subtitle ? 112 : 82;
  const x = Math.round(board.boardX + (board.boardW - w) / 2);
  const y = Math.round(board.boardY + (board.boardH - h) / 2);
  const cx = x + w / 2;

  g.save();
  drawBannerBackdropGlow(g, { cx, cy: y + h / 2, w }, isVictory, time);
  drawBannerCard(g, { x, y, w, h }, isVictory);
  drawBannerBadges(g, { cx, y, w }, isVictory, subtitle);

  // Main banner title
  g.fillStyle = PALETTE.textPrimary;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 20px ${FONTS.display}`;
  g.fillText(title, cx, y + 51);
  g.restore();
}
