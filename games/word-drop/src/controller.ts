import { AutoRepeat } from '@halo/game-utils';

export type Action = 'left' | 'right' | 'down' | 'drop' | 'hold' | 'hint';

export interface ActionSink {
  moveHorizontal(direction: -1 | 1): void;
  softDrop(): void;
  hardDrop(): void;
  hold(): void;
  hint(): void;
}

const SIDE_TIMING = { dasMs: 160, arrMs: 70 };
const DOWN_TIMING = { dasMs: 120, arrMs: 55 };

const KEY_ACTIONS: Record<string, Action> = {
  ArrowLeft: 'left',
  a: 'left',
  A: 'left',
  ArrowRight: 'right',
  d: 'right',
  D: 'right',
  ArrowDown: 'down',
  s: 'down',
  S: 'down',
  ' ': 'drop',
  ArrowUp: 'hold',
  w: 'hold',
  c: 'hold',
  C: 'hold',
  Shift: 'hold',
  h: 'hint',
  H: 'hint',
};

export const actionForKey = (key: string): Action | undefined => KEY_ACTIONS[key];

/** Turns keys, buttons and gestures into game actions; left, right and down repeat while held. */
export class Controller {
  private readonly left = new AutoRepeat(SIDE_TIMING);
  private readonly right = new AutoRepeat(SIDE_TIMING);
  private readonly down = new AutoRepeat(DOWN_TIMING);
  enabled = false;

  constructor(private readonly sink: ActionSink) {}

  press(action: Action): void {
    if (!this.enabled) return;
    if (action === 'left') this.hold(this.left, this.right, -1);
    else if (action === 'right') this.hold(this.right, this.left, 1);
    else if (action === 'down') this.down.press(() => this.sink.softDrop());
    else if (action === 'drop') this.sink.hardDrop();
    else if (action === 'hold') this.sink.hold();
    else this.sink.hint();
  }

  release(action: Action): void {
    if (action === 'left') this.left.release();
    else if (action === 'right') this.right.release();
    else if (action === 'down') this.down.release();
  }

  releaseAll(): void {
    this.left.release();
    this.right.release();
    this.down.release();
  }

  update(dtMs: number): void {
    if (!this.enabled) return;
    this.left.update(dtMs, () => this.sink.moveHorizontal(-1));
    this.right.update(dtMs, () => this.sink.moveHorizontal(1));
    this.down.update(dtMs, () => this.sink.softDrop());
  }

  private hold(active: AutoRepeat, other: AutoRepeat, direction: -1 | 1): void {
    other.release();
    active.press(() => this.sink.moveHorizontal(direction));
  }
}
