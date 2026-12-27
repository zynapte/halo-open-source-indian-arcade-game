import type { GameContext, SwipeDirection } from '@halo/game-sdk';
import type { Direction } from './logic/types';

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up',
  KeyW: 'up',
  w: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  s: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  a: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  d: 'right',
};

export interface InputHandlers {
  onMove: (direction: Direction) => void;
  onUndo: () => void;
}

/** Subscribe to swipes (the host's gesture recognizer) and keys; returns an unsubscribe. */
export function registerInputs(ctx: GameContext, handlers: InputHandlers): () => void {
  const offSwipe = ctx.input.on('swipe', (event: { direction: SwipeDirection }) =>
    handlers.onMove(event.direction),
  );
  const offKey = ctx.input.on('key', (event) => {
    if (!event.pressed) return;
    const direction = KEY_DIRECTIONS[event.key];
    if (direction) handlers.onMove(direction);
    else if (event.key === 'z' || event.key === 'Backspace') handlers.onUndo();
  });
  return () => {
    offSwipe();
    offKey();
  };
}
