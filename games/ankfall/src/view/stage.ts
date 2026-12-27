import { TweenRunner, type easings } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Board, Step } from '../logic/types';

export interface Sprite {
  id: number;
  value: number;
  col: number;
  row: number;
  scale: number;
  alpha: number;
}

export interface FloatText {
  col: number;
  row: number;
  text: string;
  alpha: number;
  lift: number;
}

export interface ChainBanner {
  count: number;
  scale: number;
  alpha: number;
}

type Prop = 'col' | 'row' | 'scale' | 'alpha';
type Easing = keyof typeof easings;

const noop = (): void => {};
const PULSE = 1.22;
const CASH_SCALE = 1.5;
const FLOAT_FADE_FROM = 0.7;

/** Tile sprites and the animations that carry the board from one state to the next. */
export class Stage {
  readonly sprites = new Map<number, Sprite>();
  readonly floats: FloatText[] = [];
  readonly chain: ChainBanner = { count: 0, scale: 1, alpha: 0 };
  private readonly runner = new TweenRunner();

  update(dtMs: number): void {
    this.runner.tick(dtMs);
  }

  sync(board: Board): void {
    this.runner.clear();
    this.sprites.clear();
    this.floats.length = 0;
    this.chain.count = 0;
    this.chain.alpha = 0;
    for (const { x, y, value } of board.entries()) this.add(value.id, value.value, x, y);
  }

  /** Play resolution steps one after another, calling `onStep` as each begins, then `done`. */
  playSteps(
    steps: readonly Step[],
    onStep: (step: Step, index: number) => void,
    done: () => void,
  ): void {
    steps.forEach((step, index) => {
      this.at(index * CONFIG.timing.stepMs, () => {
        this.applyStep(step);
        onStep(step, index);
      });
    });
    const end = steps.length * CONFIG.timing.stepMs;
    this.tweenValue(
      [1, 0],
      { delayMs: end, durationMs: CONFIG.timing.slideMs },
      { onUpdate: (v) => (this.chain.alpha = v) },
    );
    this.runner.whenIdle(() => {
      this.chain.count = 0;
      done();
    });
  }

  private applyStep(step: Step): void {
    const { slideMs, popMs } = CONFIG.timing;
    const cash = step.kind === 'cash';
    for (const gone of step.removed) this.dismiss(gone, step.board, cash);
    for (const { x, y, value } of step.board.entries()) {
      const sprite = this.sprites.get(value.id) ?? this.add(value.id, value.value, x, y);
      if (sprite.value !== value.value) this.pulse(sprite, value.value, popMs);
      this.tween(sprite, 'col', x, { durationMs: slideMs, easing: 'easeOutCubic' });
      this.tween(sprite, 'row', y, { durationMs: slideMs, easing: 'easeOutBack' });
    }
    if (step.kind === 'merge' || cash) this.showScore(step);
  }

  private dismiss(gone: Step['removed'][number], board: Board, cash: boolean): void {
    const sprite = this.sprites.get(gone.id);
    if (!sprite) return;
    const target = gone.into === null ? null : this.positionOf(board, gone.into);
    if (target) {
      this.tween(sprite, 'col', target.x, {
        durationMs: CONFIG.timing.slideMs,
        easing: 'easeOutCubic',
      });
      this.tween(sprite, 'row', target.y, {
        durationMs: CONFIG.timing.slideMs,
        easing: 'easeOutCubic',
      });
    }
    if (cash)
      this.tween(sprite, 'scale', CASH_SCALE, {
        durationMs: CONFIG.timing.popMs,
        easing: 'easeOutCubic',
      });
    this.tweenValue(
      [sprite.alpha, 0],
      { delayMs: 0, durationMs: CONFIG.timing.popMs },
      {
        onUpdate: (v) => (sprite.alpha = v),
        onDone: () => this.sprites.delete(gone.id),
      },
    );
  }

  private showScore(step: Step): void {
    const at = this.positionOf(step.board, step.changed[0] ?? -1) ?? { x: 2, y: 4 };
    const label = step.chain > 1 ? `+${step.points} x${step.chain}` : `+${step.points}`;
    const text: FloatText = { col: at.x, row: at.y, text: label, alpha: 1, lift: 0 };
    this.floats.push(text);
    this.chain.count = step.chain;
    this.chain.alpha = step.chain > 1 ? 1 : 0;
    this.tweenValue(
      [0, 1],
      { delayMs: 0, durationMs: CONFIG.timing.stepMs * 3 },
      {
        onUpdate: (v) => {
          text.lift = v;
          text.alpha = v < FLOAT_FADE_FROM ? 1 : (1 - v) / (1 - FLOAT_FADE_FROM);
        },
        onDone: () => this.floats.splice(this.floats.indexOf(text), 1),
      },
    );
  }

  private positionOf(board: Board, id: number): { x: number; y: number } | null {
    return board.entries().find((entry) => entry.value.id === id) ?? null;
  }

  private pulse(sprite: Sprite, value: number, popMs: number): void {
    sprite.value = value;
    sprite.scale = PULSE;
    this.tween(sprite, 'scale', 1, { durationMs: popMs, easing: 'easeOutBack' });
  }

  private at(delayMs: number, action: () => void): void {
    this.runner.add({ from: 0, to: 1, durationMs: 1, delayMs, onUpdate: noop, onDone: action });
  }

  private tweenValue(
    range: [number, number],
    timing: { delayMs: number; durationMs: number },
    handlers: { onUpdate: (value: number) => void; onDone?: () => void },
  ): void {
    this.runner.add({
      from: range[0],
      to: range[1],
      ...timing,
      easing: 'easeOutCubic',
      ...handlers,
    });
  }

  private tween(
    sprite: Sprite,
    prop: Prop,
    to: number,
    timing: { durationMs: number; easing: Easing },
  ): void {
    const { durationMs, easing } = timing;
    if (sprite[prop] === to) return;
    this.runner.add({
      from: sprite[prop],
      to,
      durationMs,
      easing,
      onUpdate: (v) => (sprite[prop] = v),
    });
  }

  private add(id: number, value: number, col: number, row: number): Sprite {
    const sprite: Sprite = { id, value, col, row, scale: 1, alpha: 1 };
    this.sprites.set(id, sprite);
    return sprite;
  }
}
