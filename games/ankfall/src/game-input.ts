import type { GameContext } from '@halo/game-sdk';
import { CONFIG } from './config';
import { type Controller } from './controller';

const SOFT_START = 0.5;
/** A drag moves a column once it covers this share of a cell. */
const DRAG_STEP = 0.75;

/** The whole screen is the control: tap rotates, drag slides the piece, drag down speeds it up, flick down hard-drops. */
export function bindGestures(
  ctx: GameContext,
  controller: Controller,
  cellSize: () => number,
): () => void {
  let dragX = 0;
  let dragY = 0;
  const off = [
    ctx.input.on('tap', () => controller.press('rotate')),
    ctx.input.on('dragStart', () => {
      dragX = 0;
      dragY = 0;
    }),
    ctx.input.on('dragEnd', () => controller.release('down')),
    ctx.input.on('dragMove', (event) => {
      dragX += event.dx;
      dragY += event.dy;
      const cell = cellSize();
      if (dragY > cell * SOFT_START) controller.press('down');
      else controller.release('down');
      const step = cell * DRAG_STEP;
      for (; Math.abs(dragX) >= step; dragX -= Math.sign(dragX) * step) {
        const action = dragX > 0 ? 'right' : 'left';
        controller.press(action);
        controller.release(action);
      }
    }),
    ctx.input.on('swipe', (event) => {
      controller.release('down');
      if (event.direction === 'down' && event.velocity >= CONFIG.flickDropVelocity)
        controller.press('drop');
    }),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}
