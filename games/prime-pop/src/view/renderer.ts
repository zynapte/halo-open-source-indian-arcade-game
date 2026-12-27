import { CONFIG } from '../config';
import { inDanger } from '../logic/board';
import { canPop, selectedSum } from '../logic/game';
import { isPrime } from '../logic/primes';
import type { GameState } from '../logic/types';
import { drawBoard, drawTile } from './draw';
import { drawButtons, drawCollection, drawSpawnBar, drawStatus, drawSumBadge } from './hud';
import { computeLayout, type Insets, type Layout } from './layout';
import type { ParticleSystem } from './particles';
import type { Stage } from './stage';

/** Paints the whole scene; owns no game state. */
export class Renderer {
  layout: Layout = computeLayout(390, 844);

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  resize(width: number, height: number, insets?: Insets): void {
    this.layout = computeLayout(width, height, insets);
  }

  render(state: GameState, stage: Stage, particles: ParticleSystem): void {
    const { ctx, layout } = this;
    ctx.clearRect(0, 0, layout.width, layout.height);
    ctx.fillStyle = CONFIG.colors.bg;
    ctx.fillRect(0, 0, layout.width, layout.height);
    drawStatus(ctx, layout, state);
    drawSpawnBar(ctx, layout, state);
    drawCollection(ctx, layout, state, selectedSum(state));
    drawSumBadge(ctx, layout, state, stage.shake);
    drawBoard(ctx, layout, inDanger(state.tiles) && state.status === 'playing', performance.now());
    const ready = state.selected.length > 0 && isPrime(selectedSum(state));
    for (const sprite of stage.sprites.values()) {
      const selected = state.selected.includes(sprite.id);
      drawTile(ctx, layout, sprite, { selected, primeReady: selected && ready });
    }
    drawButtons(ctx, layout, state, canPop(state));
    particles.render(ctx);
  }
}
