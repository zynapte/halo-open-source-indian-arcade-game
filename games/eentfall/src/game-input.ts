import type { GameContext } from '@halo/game-sdk';
import { CONFIG } from './config';
import { type Action, type Controller } from './controller';

const SOFT_STEP = 1.2;
/** A drag moves a column once it covers this share of a cell, so it feels responsive. */
const DRAG_STEP = 0.8;

/**
 * Touch scheme for the whole screen (no buttons): tap the right half to rotate clockwise, the left half to
 * rotate back, tap the Hold box to hold, drag to move and soft-drop, flick down to hard-drop, flick up to hold.
 */
export function bindGestures(
  ctx: GameContext,
  controller: Controller,
  steps: {
    cellSize: () => number;
    softStep: () => void;
    tapAction: (x: number, y: number) => Action;
  },
): () => void {
  let dragX = 0;
  let dragY = 0;
  const off = [
    ctx.input.on('tap', (event) => controller.press(steps.tapAction(event.x, event.y))),
    ctx.input.on('dragStart', () => {
      dragX = 0;
      dragY = 0;
    }),
    ctx.input.on('dragMove', (event) => {
      dragX += event.dx;
      dragY += event.dy;
      const cell = steps.cellSize();
      const step = cell * DRAG_STEP;
      for (; Math.abs(dragX) >= step; dragX -= Math.sign(dragX) * step) {
        controller.press(dragX > 0 ? 'right' : 'left');
        controller.release(dragX > 0 ? 'right' : 'left');
      }
      for (; dragY >= cell * SOFT_STEP; dragY -= cell * SOFT_STEP) steps.softStep();
    }),
    ctx.input.on('swipe', (event) => {
      if (event.direction === 'up') controller.press('hold');
      else if (event.direction === 'down' && event.velocity >= CONFIG.flickDropVelocity) {
        controller.press('drop');
      }
    }),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}
