import { TweenRunner, type easings, motionReduced } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Tile } from '../logic/types';

export interface Sprite {
  id: number;
  value: number;
  col: number;
  /** Fractional row so tiles can slide and fall between cells. */
  row: number;
  scale: number;
  alpha: number;
}

type Prop = 'col' | 'row' | 'scale' | 'alpha';
type Easing = keyof typeof easings;
interface Timing {
  durationMs: number;
  easing: Easing;
}

const ENTER_OFFSET = 1;
const POP_SCALE = 1.35;

/** Tile sprites and the little animations between board states, driven by one TweenRunner. */
export class Stage {
  readonly sprites = new Map<number, Sprite>();
  /** 1 right after a wrong guess, easing back to 0: the sum badge shakes with it. */
  shake = 0;
  private readonly runner = new TweenRunner();

  update(dtMs: number): void {
    this.runner.tick(dtMs);
  }

  /** Snap straight to a board (new game, resume). */
  sync(tiles: readonly Tile[]): void {
    this.runner.clear();
    this.sprites.clear();
    this.shake = 0;
    for (const tile of tiles) this.add(tile, tile.row, 1);
  }

  /** Move to a new board state: removed tiles pop, others slide/fall, new ones rise in from below. */
  apply(tiles: readonly Tile[], removed: readonly Tile[] = []): void {
    for (const tile of removed) this.pop(tile.id);
    const { slideMs } = CONFIG.timing;
    for (const tile of tiles) {
      const sprite = this.sprites.get(tile.id) ?? this.add(tile, tile.row + ENTER_OFFSET, 0);
      this.tween(sprite, 'col', tile.col, { durationMs: slideMs, easing: 'easeOutCubic' });
      this.tween(sprite, 'row', tile.row, { durationMs: slideMs, easing: 'easeOutBack' });
      this.tween(sprite, 'alpha', 1, { durationMs: slideMs, easing: 'easeOutCubic' });
    }
  }

  /** Wrong sum: shake the badge. */
  wobble(): void {
    this.runner.add({
      from: 1,
      to: 0,
      durationMs: CONFIG.timing.shakeMs,
      easing: 'easeOutCubic',
      onUpdate: (value) => {
        this.shake = motionReduced() ? 0 : value;
      },
    });
  }

  private pop(id: number): void {
    const sprite = this.sprites.get(id);
    if (!sprite) return;
    const { popMs } = CONFIG.timing;
    this.tween(sprite, 'scale', POP_SCALE, { durationMs: popMs, easing: 'easeOutCubic' });
    this.runner.add({
      from: sprite.alpha,
      to: 0,
      durationMs: popMs,
      onUpdate: (value) => {
        sprite.alpha = value;
      },
      onDone: () => this.sprites.delete(id),
    });
  }

  private tween(sprite: Sprite, prop: Prop, to: number, timing: Timing): void {
    const { durationMs, easing } = timing;
    if (sprite[prop] === to) return;
    this.runner.add({
      from: sprite[prop],
      to,
      durationMs,
      easing,
      onUpdate: (value) => {
        sprite[prop] = value;
      },
    });
  }

  private add(tile: Tile, row: number, alpha: number): Sprite {
    const sprite: Sprite = { id: tile.id, value: tile.value, col: tile.col, row, scale: 1, alpha };
    this.sprites.set(tile.id, sprite);
    return sprite;
  }
}
