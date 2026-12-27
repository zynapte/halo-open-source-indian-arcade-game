import type { InputEvent, InputService, Unsubscribe } from '@halo/game-sdk';

type Handler = (event: InputEvent) => void;

/** Typed publish/subscribe for input events; drops events while disabled. */
export class InputEmitter {
  private readonly handlers = new Map<InputEvent['type'], Set<Handler>>();
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  emit = (event: InputEvent): void => {
    if (!this.enabled) return;
    this.handlers.get(event.type)?.forEach((handler) => handler(event));
  };

  on: InputService['on'] = (type, handler) => {
    const set = this.handlers.get(type) ?? new Set<Handler>();
    const wrapped = handler as Handler;
    set.add(wrapped);
    this.handlers.set(type, set);
    const unsubscribe: Unsubscribe = () => set.delete(wrapped);
    return unsubscribe;
  };

  clear(): void {
    this.handlers.clear();
  }
}
