import { FONTS, PALETTE } from '../config';
import type { HudViewModel } from '../hud-model';
import { drawButtonGlyph, drawTimerIcon } from './hud-glyphs';
import type { ButtonRect, Rect, SceneLayout } from './layout';

function glass(g: CanvasRenderingContext2D, rect: Rect, radius: number): void {
  g.beginPath();
  g.roundRect(rect.x, rect.y + 2, rect.w, rect.h, radius);
  g.fillStyle = 'rgba(0, 0, 0, 0.35)';
  g.fill();

  g.beginPath();
  g.roundRect(rect.x, rect.y, rect.w, rect.h, radius);
  const fill = g.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  fill.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
  fill.addColorStop(1, 'rgba(255, 255, 255, 0.03)');
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.13)';
  g.lineWidth = 1;
  g.stroke();
}

/** Lucide `shield` icon path. */
const SHIELD = new Path2D(
  'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
);

function drawLivesBadge(g: CanvasRenderingContext2D, x: number, y: number, count: number): void {
  g.save();
  g.beginPath();
  g.roundRect(x, y, 48, 26, 7);
  g.fillStyle = 'rgba(255, 255, 255, 0.08)';
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  g.lineWidth = 1;
  g.stroke();

  // Lucide "shield" (24x24 path), scaled into the badge: lives are shields, never hearts.
  g.save();
  g.translate(x + 5, y + 4);
  g.scale(0.75, 0.75);
  g.strokeStyle = PALETTE.danger;
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  g.stroke(SHIELD);
  g.restore();

  g.fillStyle = PALETTE.textPrimary;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = `800 13px ${FONTS.display}`;
  g.fillText(String(count), x + 25, y + 13);
  g.restore();
}

function drawCardContent(
  g: CanvasRenderingContext2D,
  rect: Rect,
  hud: HudViewModel,
  time: number,
): void {
  const leftX = rect.x + 16;
  const rightX = rect.x + rect.w - 16;
  g.textBaseline = 'middle';

  // Left side: Mode Label + Room Title
  g.textAlign = 'left';
  g.fillStyle = PALETTE.hintGold;
  g.font = `800 10px ${FONTS.display}`;
  g.fillText(hud.modeLabel, leftX, rect.y + 16);

  g.fillStyle = PALETTE.textPrimary;
  g.font = `800 18px ${FONTS.display}`;
  g.fillText(hud.title, leftX, rect.y + 34, rect.w * 0.5);

  if (hud.showLives) {
    drawLivesBadge(g, rect.x + rect.w / 2 - 24, rect.y + 18, hud.lives);
  }

  // Right side: Stat Label + Value
  g.textAlign = 'right';
  g.fillStyle = PALETTE.textMuted;
  g.font = `800 10px ${FONTS.display}`;
  g.fillText(hud.timerText ? 'TIME' : 'ARROWS', rightX, rect.y + 16);

  const pulse = hud.timerUrgent ? 0.55 + 0.45 * Math.sin(time * 9) : 1;
  g.globalAlpha = pulse;
  g.fillStyle = hud.timerUrgent ? PALETTE.danger : PALETTE.textPrimary;
  g.font = `800 18px ${FONTS.display}`;
  const statVal = hud.timerText ?? hud.movesText;
  g.fillText(statVal, rightX, rect.y + 34);

  if (hud.timerText) {
    const w = g.measureText(statVal).width;
    drawTimerIcon(
      g,
      rightX - w - 12,
      rect.y + 34,
      hud.timerUrgent ? PALETTE.danger : PALETTE.hintGold,
    );
  }
  g.globalAlpha = 1;
}

function drawTopHudCard(
  g: CanvasRenderingContext2D,
  rect: Rect,
  hud: HudViewModel,
  time: number,
): void {
  g.save();
  glass(g, rect, 18);
  drawCardContent(g, rect, hud, time);
}

function drawRoundButton(g: CanvasRenderingContext2D, btn: ButtonRect, enabled: boolean): void {
  g.save();
  glass(g, btn, 16);
  g.globalAlpha = enabled ? 1 : 0.4;
  drawButtonGlyph(g, btn.id, btn.x + btn.w / 2, btn.y + btn.h / 2);
  g.restore();
}

function drawHintPill(g: CanvasRenderingContext2D, btn: ButtonRect, hud: HudViewModel): void {
  const isSuccess = hud.statusTone === 'success';
  const isDanger = hud.statusTone === 'danger';

  g.save();
  g.beginPath();
  g.roundRect(btn.x, btn.y, btn.w, btn.h, 14);
  const fill = isSuccess
    ? 'rgba(16, 185, 129, 0.18)'
    : isDanger
      ? 'rgba(244, 63, 94, 0.18)'
      : 'rgba(255, 255, 255, 0.05)';
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = isSuccess
    ? 'rgba(52, 211, 153, 0.5)'
    : isDanger
      ? 'rgba(251, 113, 133, 0.5)'
      : 'rgba(255, 255, 255, 0.09)';
  g.lineWidth = 1;
  g.stroke();

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = isSuccess ? '#34D399' : isDanger ? '#FB7185' : PALETTE.textMuted;
  g.font = `600 12px ${FONTS.body}`;
  const label = isSuccess
    ? `✨ ${hud.statusText}`
    : isDanger
      ? `⚠ ${hud.statusText}`
      : hud.statusText;
  g.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, btn.w - 18);
  g.restore();
}

export function drawHud(
  g: CanvasRenderingContext2D,
  layout: SceneLayout,
  hud: HudViewModel,
  time: number,
): void {
  drawTopHudCard(g, layout.hudRect, hud, time);
  for (const btn of layout.buttons) {
    if (btn.id === 'hint') {
      drawHintPill(g, btn, hud);
    } else {
      const enabled = btn.id === 'undo' ? hud.canUndo : true;
      drawRoundButton(g, btn, enabled);
    }
  }
}
