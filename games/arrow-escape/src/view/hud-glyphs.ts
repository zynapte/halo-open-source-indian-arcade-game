import { PALETTE } from '../config';
import type { ButtonId } from './layout';

function drawHintGlyph(g: CanvasRenderingContext2D): void {
  g.beginPath();
  g.arc(0, -3, 6.5, Math.PI * 0.78, Math.PI * 2.22);
  g.lineTo(2.5, 5);
  g.lineTo(-2.5, 5);
  g.closePath();
  g.stroke();
  g.beginPath();
  g.moveTo(0, 1.5);
  g.lineTo(0, -5.5);
  g.moveTo(-2.5, -2.5);
  g.lineTo(0, -5.5);
  g.lineTo(2.5, -2.5);
  g.stroke();
}

function drawGuideGlyph(g: CanvasRenderingContext2D): void {
  g.beginPath();
  g.moveTo(-6, 7);
  g.lineTo(-6, -7);
  g.moveTo(6, -7);
  g.lineTo(6, 7);
  g.moveTo(-8, -3.5);
  g.lineTo(8, -3.5);
  g.moveTo(8, 3.5);
  g.lineTo(-8, 3.5);
  g.stroke();
}

function drawUndoGlyph(g: CanvasRenderingContext2D): void {
  g.beginPath();
  g.arc(1, 1.5, 6.5, Math.PI * 1.1, Math.PI * 0.25);
  g.stroke();
  g.beginPath();
  g.moveTo(-7.5, -2);
  g.lineTo(-3.5, -6);
  g.moveTo(-7.5, -2);
  g.lineTo(-2.5, 1);
  g.stroke();
}

function drawResetGlyph(g: CanvasRenderingContext2D): void {
  g.beginPath();
  g.arc(0, 0, 7, -Math.PI * 0.2, Math.PI * 1.45);
  g.stroke();
  g.beginPath();
  g.moveTo(6.5, -5.5);
  g.lineTo(7, -1.2);
  g.lineTo(2.5, -1.8);
  g.stroke();
}

const GLYPH_DRAWERS: Readonly<Record<ButtonId, (g: CanvasRenderingContext2D) => void>> = {
  hint: drawHintGlyph,
  guide: drawGuideGlyph,
  undo: drawUndoGlyph,
  reset: drawResetGlyph,
};

export function drawButtonGlyph(
  g: CanvasRenderingContext2D,
  id: ButtonId,
  cx: number,
  cy: number,
): void {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = PALETTE.textPrimary;
  g.lineWidth = 1.7;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  GLYPH_DRAWERS[id](g);
  g.restore();
}

export function drawTimerIcon(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
): void {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = color;
  g.lineWidth = 1.5;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, 1, 6.5, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(0, 1);
  g.lineTo(0, -2.5);
  g.lineTo(2.5, 1);
  g.stroke();
  g.beginPath();
  g.moveTo(-2, -6.5);
  g.lineTo(2, -6.5);
  g.stroke();
  g.restore();
}
