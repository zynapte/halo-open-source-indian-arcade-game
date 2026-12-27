import type { GameContext } from '@halo/game-sdk';

export interface ActionSink<A> {
  press(action: A): void;
  release(action: A): void;
}

/** Sends held keys to `sink` once per press, ignoring the system's key repeat. */
export function bindActionKeys<A>(
  input: GameContext['input'],
  actionFor: (key: string) => A | null,
  sink: ActionSink<A>,
): () => void {
  const held = new Set<string>();
  return input.on('key', (event) => {
    const action = actionFor(event.key);
    if (!action) return;
    if (!event.pressed) {
      held.delete(event.key);
      sink.release(action);
    } else if (!held.has(event.key)) {
      held.add(event.key);
      sink.press(action);
    }
  });
}
