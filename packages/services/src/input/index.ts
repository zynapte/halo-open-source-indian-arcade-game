import type { InputService, SwipeDirection } from '@halo/game-sdk';
import { InputEmitter } from './emitter';
import { GestureRecognizer, type PointerSample } from './gesture-recognizer';

type PointerPhase = PointerSample['type'];
const POINTER_PHASES: ReadonlyArray<readonly [string, PointerPhase]> = [
  ['pointerdown', 'down'],
  ['pointermove', 'move'],
  ['pointerup', 'up'],
  ['pointercancel', 'cancel'],
];

/** Wire primary-pointer events on `root` into the gesture recognizer; returns an unbinder. */
function bindPointers(
  root: HTMLElement,
  recognizer: GestureRecognizer,
  emitter: InputEmitter,
): () => void {
  const listeners = POINTER_PHASES.map(([domType, type]) => {
    const listener = (event: Event): void => {
      const pointer = event as PointerEvent;
      if (!pointer.isPrimary) return;
      const at = { x: pointer.clientX, y: pointer.clientY };
      if (type === 'down') emitter.emit({ type: 'press', ...at });
      recognizer.feed({ type, ...at, t: performance.now() });
      if (type === 'up' || type === 'cancel') emitter.emit({ type: 'release', ...at });
    };
    root.addEventListener(domType, listener);
    return [domType, listener] as const;
  });
  return () =>
    listeners.forEach(([domType, listener]) => root.removeEventListener(domType, listener));
}

const ARROW_SWIPES: Record<string, SwipeDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};
const KEY_SWIPE_VELOCITY = 1;

/** Arrow keys become swipes and space becomes a tap, so desktop browsers can drive touch games. */
function emitKeyGesture(emitter: InputEmitter, root: HTMLElement, key: string): void {
  const rect = root.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const direction = ARROW_SWIPES[key];
  if (direction) emitter.emit({ type: 'swipe', direction, velocity: KEY_SWIPE_VELOCITY, x, y });
  else if (key === ' ') emitter.emit({ type: 'tap', x, y });
}

/** Keyboard events, for the dev harness and desktop only. */
function bindKeys(emitter: InputEmitter, root: HTMLElement, gestures: boolean): () => void {
  const onKey = (pressed: boolean) => (event: KeyboardEvent) => {
    emitter.emit({ type: 'key', key: event.key, pressed });
    if (pressed && gestures) emitKeyGesture(emitter, root, event.key);
  };
  const down = onKey(true);
  const up = onKey(false);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

export interface InputOptions {
  /** Map arrow keys to swipes and space to a tap (dev harness). */
  keyboardGestures?: boolean;
}

/** Unified touch/gesture/keyboard input built on Pointer Events. */
export function createInputService(
  root: HTMLElement,
  options: InputOptions = {},
): InputService & { dispose: () => void } {
  const emitter = new InputEmitter();
  const recognizer = new GestureRecognizer(emitter.emit);
  root.style.touchAction = 'none';
  const unbindPointers = bindPointers(root, recognizer, emitter);
  const unbindKeys = bindKeys(emitter, root, options.keyboardGestures ?? false);

  return {
    on: emitter.on,
    setEnabled: (enabled) => emitter.setEnabled(enabled),
    dispose() {
      unbindPointers();
      unbindKeys();
      emitter.clear();
    },
  };
}
