import { CONFIG } from '../config';
import { landingY } from '../logic/piece';
import type { GameState, Piece } from '../logic/types';
import { drawBoardFrame, drawPiece, drawSprite } from './draw';
import { drawChain, drawFloat, drawHint, drawHud } from './hud';
import { computeLayout, type Insets, type Layout } from './layout';
import type { Stage } from './stage';

const HINT_PIECES = 2;

/** Paints the whole scene; owns no game state. */
export class Renderer {
  layout: Layout = computeLayout(390, 844);

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  resize(width: number, height: number, insets?: Insets): void {
    this.layout = computeLayout(width, height, insets);
  }

  /** `showPiece` is false while a resolution is animating (the next piece waits its turn). */
  render(state: GameState, stage: Stage, next: Piece[], showPiece: boolean): void {
    const { ctx, layout } = this;
    ctx.fillStyle = CONFIG.colors.bg;
    ctx.fillRect(0, 0, layout.width, layout.height);
    drawHud(ctx, layout, state, next);
    drawBoardFrame(ctx, layout);
    for (const sprite of stage.sprites.values()) drawSprite(ctx, layout, sprite);
    if (showPiece && state.status === 'playing') {
      drawPiece(ctx, layout, { ...state.piece, y: landingY(state.board, state.piece) }, true);
      drawPiece(ctx, layout, state.piece, false);
    }
    if (state.locked < HINT_PIECES) drawHint(ctx, layout);
    for (const item of stage.floats) drawFloat(ctx, layout, item);
    drawChain(ctx, layout, stage.chain);
  }
}
