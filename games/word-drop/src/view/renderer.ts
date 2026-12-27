import { CONFIG } from '../config';
import type { GameState } from '../logic/state';
import { drawBoard, type BoardFx } from './board-draw';
import { drawDock, drawStats, drawTips } from './hud';
import { computeLayout, type Insets, type Layout } from './layout';
import type { ParticleSystem } from './particles';

/** Paints the whole screen in CSS pixels; there are no DOM buttons, the screen itself is the control. */
export class GameRenderer {
  layout: Layout = computeLayout(390, 844);

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  resize(width: number, height: number, insets?: Insets): void {
    this.layout = computeLayout(width, height, insets);
  }

  get cellSize(): number {
    return this.layout.cell;
  }

  get boardCenter(): { x: number; y: number } {
    const { board } = this.layout;
    return { x: board.x + board.w / 2, y: board.y + board.h / 2 };
  }

  /** Screen position of the top-left of a board cell, for effects. */
  cellOrigin(col: number, row: number): { x: number; y: number } {
    const { board, cell } = this.layout;
    return { x: board.x + col * cell, y: board.y + row * cell };
  }

  render(state: GameState, particles: ParticleSystem, fx: BoardFx & { tips: boolean }): void {
    const { ctx, layout } = this;
    ctx.fillStyle = CONFIG.colors.bg;
    ctx.fillRect(0, 0, layout.width, layout.height);
    drawStats(ctx, layout, state);
    drawDock(ctx, layout, state);
    drawBoard(ctx, layout, state, fx);
    if (fx.tips) drawTips(ctx, layout);
    particles.render(ctx);
  }
}
