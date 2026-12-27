import type { View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState, Player } from '../logic/types';
import { drawBoard, drawStrikeLine } from './draw-board';
import { drawFooter } from './draw-footer';
import { drawHud } from './draw-hud';
import { drawStatus } from './draw-status';
import type { BoardLayout } from './layout';
import type { ParticleSystem } from './particles';

export interface RenderContext {
  view: View;
  layout: BoardLayout;
  state: GameState;
  particles: ParticleSystem;
  strikeProgress: number;
  animTime: number;
}

export class TicTacToeRenderer {
  draw(g: CanvasRenderingContext2D, ctx: RenderContext): void {
    const { view, layout, state, particles, strikeProgress, animTime } = ctx;

    this.drawBackground(g, view);
    drawHud(g, layout, state);
    drawStatus(g, layout, state, animTime);
    drawBoard(g, layout, state);

    if (state.winLine && strikeProgress > 0) {
      drawStrikeLine(g, {
        layout,
        winLine: state.winLine,
        winner: state.winner as Player,
        progress: strikeProgress,
      });
    }

    particles.draw(g);
    drawFooter(g, layout, state, animTime);
  }

  private drawBackground(g: CanvasRenderingContext2D, view: View): void {
    const grad = g.createLinearGradient(0, 0, 0, view.height);
    grad.addColorStop(0, CONFIG.colors.bgGradientTop);
    grad.addColorStop(1, CONFIG.colors.bg);
    g.fillStyle = grad;
    g.fillRect(0, 0, view.width, view.height);

    const radCyan = g.createRadialGradient(
      view.width * 0.2,
      view.top + 80,
      10,
      view.width * 0.2,
      view.top + 80,
      view.width * 0.7,
    );
    radCyan.addColorStop(0, 'rgba(0, 240, 255, 0.08)');
    radCyan.addColorStop(1, 'transparent');
    g.fillStyle = radCyan;
    g.fillRect(0, 0, view.width, view.height);

    const radMag = g.createRadialGradient(
      view.width * 0.8,
      view.bottom - 100,
      10,
      view.width * 0.8,
      view.bottom - 100,
      view.width * 0.7,
    );
    radMag.addColorStop(0, 'rgba(255, 42, 133, 0.07)');
    radMag.addColorStop(1, 'transparent');
    g.fillStyle = radMag;
    g.fillRect(0, 0, view.width, view.height);
  }
}
