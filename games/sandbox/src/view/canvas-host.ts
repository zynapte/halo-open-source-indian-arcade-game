import type { GameContext } from '@halo/game-sdk';

/** A full-size canvas inside the game root that keeps its pixel size in sync with the root. */
export class CanvasHost {
  readonly canvas = document.createElement('canvas');
  readonly context: CanvasRenderingContext2D;
  private unsubscribeResize: (() => void) | null = null;

  constructor(private readonly ctx: GameContext) {
    const context = this.canvas.getContext('2d');
    if (!context) throw new Error('2D canvas is not supported on this device');
    this.context = context;
    Object.assign(this.canvas.style, { width: '100%', height: '100%', display: 'block' });
    ctx.root.appendChild(this.canvas);
    this.fit();
    this.unsubscribeResize = ctx.onResize(() => this.fit());
  }

  private fit(): void {
    const { width, height, dpr } = this.ctx.size();
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  dispose(): void {
    this.unsubscribeResize?.();
    this.unsubscribeResize = null;
    this.canvas.remove();
  }
}
