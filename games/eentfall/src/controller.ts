import { AutoRepeat } from '@halo/game-utils';
import { CONFIG } from './config';

export type Action = 'left' | 'right' | 'down' | 'drop' | 'rotateCW' | 'rotateCCW' | 'hold';

export interface ActionSink {
  moveHorizontal(direction: -1 | 1): void;
  drop(): void;
  rotate(direction: 1 | -1): void;
  hold(): void;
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
  ArrowUp: 'rotateCW',
  w: 'rotateCW',
  x: 'rotateCW',
  X: 'rotateCW',
  z: 'rotateCCW',
  Z: 'rotateCCW',
  Control: 'rotateCCW',
  ' ': 'drop',
  c: 'hold',
  C: 'hold',
  Shift: 'hold',
};

export const actionForKey = (key: string): Action | undefined => KEY_ACTIONS[key];

/** Turns presses/releases from keys, buttons and gestures into game actions with auto-repeat. */
export class Controller {
  private readonly left = new AutoRepeat({ dasMs: CONFIG.dasMs, arrMs: CONFIG.arrMs });
  private readonly right = new AutoRepeat({ dasMs: CONFIG.dasMs, arrMs: CONFIG.arrMs });
  private soft = false;
  enabled = false;

  constructor(private readonly sink: ActionSink) {}

  get softDrop(): boolean {
    return this.soft;
  }

  press(action: Action): void {
    if (!this.enabled) return;
    switch (action) {
      case 'left':
        this.right.release();
        this.left.press(() => this.sink.moveHorizontal(-1));
        break;
      case 'right':
        this.left.release();
        this.right.press(() => this.sink.moveHorizontal(1));
        break;
      case 'down':
        this.soft = true;
        break;
      case 'drop':
        this.sink.drop();
        break;
      case 'rotateCW':
        this.sink.rotate(1);
        break;
      case 'rotateCCW':
        this.sink.rotate(-1);
        break;
      case 'hold':
        this.sink.hold();
        break;
    }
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
}
