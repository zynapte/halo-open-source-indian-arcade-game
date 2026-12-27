import type { GameContext } from '@halo/game-sdk';

const FLICK_VELOCITY = 0.7;
/** Drag distance, as a share of a cell, that counts as one soft-drop step. */
const SOFT_STEP = 0.9;

export interface Point {
  x: number;
  y: number;
}

export interface TouchActions {
  /** A finger went down at `at`. */
  press(at: Point): void;
  /** The finger moved to `at`. */
  move(at: Point): void;
  /** A slow drag downward covered one step. */
  softStep(): void;
  /** A fast flick downward. */
  flick(): void;
  cellSize(): number;
}

/**
 * The whole screen is the control: touch a column and the letter goes there, drag to follow your finger, drag down
 * to speed it up, flick down to drop it. Tapping the Hold box or the Hint button is handled by `press`.
 */
export function bindTouch(
  ctx: GameContext,
  local: (e: { x: number; y: number }) => Point,
  a: TouchActions,
): () => void {
  let dragY = 0;
  const off = [
    ctx.input.on('press', (e) => a.press(local(e))),
    ctx.input.on('dragStart', () => {
      dragY = 0;
    }),
    ctx.input.on('dragMove', (e) => {
      a.move(local(e));
      dragY += Math.max(0, e.dy);
      const step = a.cellSize() * SOFT_STEP;
      for (; dragY >= step; dragY -= step) a.softStep();
    }),
    ctx.input.on('swipe', (e) => {
      if (e.direction === 'down' && e.velocity >= FLICK_VELOCITY) a.flick();
    }),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}
