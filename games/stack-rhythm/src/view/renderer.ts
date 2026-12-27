import { CONFIG } from '../config';
import type { GameState } from '../logic/state';
import { drawIsoBlock, type View } from './draw-helpers';
import type { ParticleSystem } from './particles';

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const SHELL_HUD = 64;
const VISIBLE_LAYERS = 25;
const ORIGIN_Y_SHARE = 0.66;

/** Paints the stack in CSS pixels (the canvas context is already scaled for the screen). */
export class GameRenderer {
  private width = 390;
  private height = 844;
  private topInset = 0;

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  resize(width: number, height: number, insets?: Insets): void {
    this.width = width;
    this.height = height;
    this.topInset = insets?.top ?? 0;
  }

  /** Centre of the play area, for effects. */
  get center(): { x: number; y: number } {
    return { x: this.width / 2, y: this.height / 2 };
  }

  render(state: GameState, particles: ParticleSystem): void {
    const { ctx, width, height } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#0D0C18');
    sky.addColorStop(1, '#07070D');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    const view: View = {
      originX: width / 2,
      originY: height * ORIGIN_Y_SHARE,
      cameraY: state.cameraY,
    };
    this.renderStack(state, view);
    for (const debris of particles.debrisList) {
      drawIsoBlock(ctx, debris.block, { ...view, cameraY: 0 }, debris.alpha);
    }
    this.renderHud(state);
    particles.renderTexts(ctx);
  }

  private renderStack(state: GameState, view: View): void {
    const start = Math.max(0, state.stack.length - VISIBLE_LAYERS);
    for (const block of state.stack.slice(start)) drawIsoBlock(this.ctx, block, view);
    if (state.activeBlock && !state.gameOver) drawIsoBlock(this.ctx, state.activeBlock, view);
  }

  private renderHud(state: GameState): void {
    const { ctx, width } = this;
    const top = SHELL_HUD + this.topInset;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = 'bold 40px "Space Grotesk", sans-serif';
    ctx.fillText(String(state.stack.length - 1), width / 2, top);
    ctx.fillStyle = CONFIG.colors.textMuted;
    ctx.font = '12px "Inter", sans-serif';
    ctx.fillText(`TEMPO ${state.bpm} BPM`, width / 2, top + 48);
    if (state.combo > 1) this.renderCombo(state.combo, top + 70);
    ctx.restore();
  }

  private renderCombo(combo: number, y: number): void {
    const { ctx, width } = this;
    const label = `PERFECT x${combo}`;
    ctx.font = 'bold 13px "Space Grotesk", sans-serif';
    const pillW = ctx.measureText(label).width + 24;
    ctx.fillStyle = 'rgba(0, 229, 168, 0.15)';
    ctx.strokeStyle = CONFIG.colors.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(width / 2 - pillW / 2, y, pillW, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CONFIG.colors.accent;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width / 2, y + 13);
  }
}
