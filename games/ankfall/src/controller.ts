import { AutoRepeat } from '@halo/game-utils';
import { CONFIG } from './config';

export type Action = 'left' | 'right' | 'down' | 'drop' | 'rotate';

export interface ActionSink {
  moveHorizontal(direction: -1 | 1): void;
  drop(): void;
  rotate(): void;
}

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
  ArrowUp: 'rotate',
  w: 'rotate',
  W: 'rotate',
  x: 'rotate',
  X: 'rotate',
  ' ': 'drop',
};

export const actionForKey = (key: string): Action | undefined => KEY_ACTIONS[key];

/** Turns presses from keys, buttons and gestures into game actions, with hold-to-repeat sideways. */
export class Controller {
  private readonly timing = { dasMs: CONFIG.dasMs, arrMs: CONFIG.arrMs };
  private readonly left = new AutoRepeat(this.timing);
  private readonly right = new AutoRepeat(this.timing);
  private soft = false;
  enabled = false;

  constructor(private readonly sink: ActionSink) {}

  get softDrop(): boolean {
    return this.soft;
  }

  press(action: Action): void {
    if (!this.enabled) return;
    if (action === 'left') this.hold(this.left, this.right, -1);
    else if (action === 'right') this.hold(this.right, this.left, 1);
    else if (action === 'down') this.soft = true;
    else if (action === 'drop') this.sink.drop();
    else this.sink.rotate();
  }

  release(action: Action): void {
    if (action === 'left') this.left.release();
    else if (action === 'right') this.right.release();
    else if (action === 'down') this.soft = false;
  }

  releaseAll(): void {
    this.left.release();
    this.right.release();
    this.soft = false;
  }

  update(dtMs: number): void {
    if (!this.enabled) return;
    this.left.update(dtMs, () => this.sink.moveHorizontal(-1));
    this.right.update(dtMs, () => this.sink.moveHorizontal(1));
  }

  private hold(active: AutoRepeat, other: AutoRepeat, direction: -1 | 1): void {
    other.release();
    active.press(() => this.sink.moveHorizontal(direction));
  }
}
