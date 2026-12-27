import { CONFIG } from '../config';
import type { SandboxState } from '../logic/state';

export function renderSandbox(
  ctx: CanvasRenderingContext2D,
  state: SandboxState,
  width: number,
  height: number,
): void {
  ctx.clearRect(0, 0, width, height);

  // Background
  ctx.fillStyle = '#0B0B12';
  ctx.fillRect(0, 0, width, height);

  // Ball
  const { x, y, colorIndex } = state.ball;
  const color = CONFIG.colors[colorIndex % CONFIG.colors.length] || '#7C5CFF';

  ctx.beginPath();
  ctx.arc(x, y, CONFIG.ballRadius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  // Glow
  ctx.shadowColor = color;
  ctx.shadowBlur = 15;

  // Score HUD
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#F5F5FA';
  ctx.font = '700 32px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.score.toString(), width / 2, 80);

  // Hint
  if (!state.seenHint) {
    ctx.fillStyle = '#9A9AB0';
    ctx.font = '500 16px Inter, sans-serif';
    ctx.fillText('Tap to score! Swipe to change color', width / 2, height - 100);
  }
}
