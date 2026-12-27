import type { Rng } from '@halo/game-sdk';
import type { TetrominoType } from '../config';
import { PIECE_TYPES } from './pieces';

export interface SavedBag {
  queue: TetrominoType[];
  shuffles: number;
}

/** 7-bag randomizer: every seven pieces contain each type exactly once. */
export class PieceBag {
  /** Next piece is the LAST element, so `pop()` is O(1). */
  private queue: TetrominoType[] = [];
  /** How many bags have been shuffled, so a restored game can realign its random stream. */
  private shuffles = 0;

  constructor(private readonly rng: Rng) {}

  next(): TetrominoType {
    this.fill(1);
    return this.queue.pop() ?? 'T';
  }

  /** Upcoming pieces, soonest first, without consuming them. */
  peek(count: number): TetrominoType[] {
    this.fill(count);
    return this.queue.slice(-count).reverse();
  }

  private fill(count: number): void {
    while (this.queue.length < count) this.queue.unshift(...this.shuffleBag());
  }

  private shuffleBag(): TetrominoType[] {
    this.shuffles++;
    return this.rng.shuffle([...PIECE_TYPES]);
  }

  serialize(): SavedBag {
    return { queue: [...this.queue], shuffles: this.shuffles };
  }

  /** Only valid on a bag built from the same seed and not used by anything else. Catches the random stream up. */
  restore(saved: SavedBag): void {
    while (this.shuffles < saved.shuffles) this.shuffleBag();
    this.queue = saved.queue.filter((type) => PIECE_TYPES.includes(type));
  }
}
