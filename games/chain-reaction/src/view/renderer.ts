import { CONFIG } from '../config';
import type { RunState } from '../logic/types';
import { drawBoardBackground, drawFloat, drawHintMarker, drawOrb, drawRing } from './draw';
import { drawBanner, drawChainCounter, drawHintButton, drawHud, drawLegend } from './hud';
import { computeLayout, type Insets, type Layout } from './layout';
import type { Stage } from './stage';

export interface Banner {
  title: string;
  subtitle: string;
  stars?: number;
}

/** Paints the whole scene; owns no game state. */
export class Renderer {
  layout: Layout = computeLayout(390, 844);

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  resize(width: number, height: number, insets?: Insets): void {
    this.layout = computeLayout(width, height, insets);
  }

  render(
    state: RunState,
    stage: Stage,
    banner: Banner | null,
    hint: { x: number; y: number } | null,
  ): void {
    const { ctx, layout } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, layout.height);
    sky.addColorStop(0, CONFIG.colors.bgTop);
    sky.addColorStop(0.55, CONFIG.colors.bg);
    sky.addColorStop(1, CONFIG.colors.bg);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, layout.width, layout.height);
    drawHud(ctx, layout, state);
    drawBoardBackground(ctx, layout);
    if (hint) drawHintMarker(ctx, layout, hint, performance.now());
    for (const sprite of stage.sprites.values()) drawOrb(ctx, layout, sprite);
    for (const ring of stage.rings) drawRing(ctx, layout, ring);
    for (const item of stage.floats) drawFloat(ctx, layout, item);
    drawChainCounter(ctx, layout, stage.chain);
    drawLegend(ctx, layout, state);
    drawHintButton(ctx, layout, state);
    if (banner) drawBanner(ctx, layout, banner);
  }
}
