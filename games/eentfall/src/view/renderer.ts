import { CONFIG } from '../config';
import type { GameState } from '../logic/state';
import { computeLayout, type Insets, type Layout } from './layout';
import type { ParticleSystem } from './particles';
import { drawBoard, drawHint, drawHold, drawNext, drawStats } from './scene';

/** The touch hint stays up until the player has locked a couple of pieces. */
export const HINT_PIECES = 2;

/** Paints the whole scene to a canvas; knows nothing about input or audio. */
export class GameRenderer {
  layout: Layout = computeLayout(390, 844);
  showHint = true;

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  resize(width: number, height: number, insets?: Insets): void {
    this.layout = computeLayout(width, height, insets);
  }

  render(state: GameState, particles: ParticleSystem): void {
    const { ctx, layout } = this;
    ctx.clearRect(0, 0, layout.width, layout.height);
    ctx.fillStyle = CONFIG.colors.bg;
    ctx.fillRect(0, 0, layout.width, layout.height);
    drawBoard(ctx, layout, state);
    drawHold(ctx, layout, state);
    drawNext(ctx, layout, state);
    drawStats(ctx, layout, state);
    if (this.showHint && state.pieces < HINT_PIECES) drawHint(ctx, layout);
    particles.render(ctx);
  }

  /** Canvas pixel position of a board row's left edge and the board's width (for line-clear effects). */
  rowSpan(row: number): { y: number; x1: number; x2: number } {
    const { board, cell } = this.layout;
    return {
      y: board.y + (row - CONFIG.hiddenRows + 0.5) * cell,
      x1: board.x,
      x2: board.x + board.w,
    };
  }

  boardCenter(): { x: number; y: number } {
    const { board } = this.layout;
    return { x: board.x + board.w / 2, y: board.y + board.h / 2 };
  }
}
