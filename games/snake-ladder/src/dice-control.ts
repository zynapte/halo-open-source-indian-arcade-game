import { ShakeMeter, type Rect, type SoundKit } from '@halo/game-utils';
import type { ActionLook } from './view/buttons';
import { drawDie, drawLuckMeter, DiceRoll } from './view/dice';
import { Fx } from './view/fx';

/** How long holding the roll button takes to reach full charge. */
const HOLD_FILL_MS = 1800;
const GOLD = '#FFC857';
const SECOND = 1000;

/** Owns the die animation, the charge (hold or phone shake) and the sparks around the die. */
export class DiceControl {
  readonly shake = new ShakeMeter();
  private readonly anim = new DiceRoll();
  private readonly fx = new Fx();
  private clock = 0;
  private pressing = false;
  private rect: Rect | null = null;
  private onImpact: (() => void) | null = null;

  /** Tick and buzz each time the die hits the ground. */
  bindSound(sound: SoundKit): void {
    this.onImpact = () => {
      sound.tone({ hz: 180, ms: 40, type: 'square', volume: 0.1 });
      sound.haptic('tap');
    };
  }

  get rolling(): boolean {
    return this.anim.rolling;
  }

  get holding(): boolean {
    return this.pressing;
  }

  /** The roll button went down: start charging. */
  beginHold(): void {
    this.pressing = true;
    void this.shake.attach();
  }

  /** The roll button came up: the charge to roll with, or null if it was not being held. */
  endHold(): number | null {
    if (!this.pressing) return null;
    this.pressing = false;
    return this.shake.power;
  }

  /** Throw the die. Clears the shake charge. */
  start(power: number): void {
    this.anim.start(power);
    this.shake.reset();
  }

  /**
   * Advance animation and sensors. Returns the shake strength when a finished phone shake should
   * roll the die, or null. Pass `canRoll` false when it is not a person's turn to roll.
   */
  update(dtMs: number, canRoll: boolean): number | null {
    this.clock += dtMs / SECOND;
    this.anim.update(dtMs);
    this.shake.update(dtMs);
    this.fx.update(dtMs);
    this.emitEffects(dtMs);
    if (!canRoll) {
      this.pressing = false;
      this.shake.reset();
      return null;
    }
    if (this.pressing) this.shake.nudge(dtMs / HOLD_FILL_MS);
    return this.shake.takeRelease();
  }

  private emitEffects(dtMs: number): void {
    const r = this.rect;
    for (let i = this.anim.takeImpacts(); i > 0; i -= 1) {
      this.onImpact?.();
      if (r)
        this.fx.burst({ x: r.x + r.w / 2, y: r.y + r.h * 0.95 }, 'rgba(255,255,255,0.8)', 6, 70);
    }
    if (r && this.anim.justLanded)
      this.fx.burst({ x: r.x + r.w / 2, y: r.y + r.h / 2 }, GOLD, 16, 130);
    const power = this.shake.power;
    if (r && power > 0.05 && Math.random() < power * dtMs * 0.03) {
      const a = Math.random() * Math.PI * 2;
      const at = {
        x: r.x + r.w / 2 + Math.cos(a) * r.w * 0.55,
        y: r.y + r.h / 2 + Math.sin(a) * r.h * 0.55,
      };
      this.fx.spark(at, GOLD);
    }
  }

  /** Everything the roll button needs to draw itself. `busy` is true while a token is moving. */
  look(busy: boolean): ActionLook {
    return {
      busy: busy || this.rolling,
      charge: this.shake.power,
      holding: this.pressing,
      time: this.clock,
    };
  }

  draw(
    g: CanvasRenderingContext2D,
    rects: { die: Rect; info: Rect },
    value: number,
    showMeter: boolean,
  ): void {
    this.rect = rects.die;
    drawDie(g, rects.die, {
      value,
      pose: this.anim.pose(),
      charge: this.shake.power,
      time: this.clock,
    });
    this.fx.draw(g);
    if (showMeter) drawLuckMeter(g, rects.info, this.shake.power);
  }
}
