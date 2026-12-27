import { TweenRunner, type easings } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Board, ChainResult, Wave } from '../logic/types';

export interface Sprite {
  id: number;
  value: number;
  col: number;
  /** Fractional row, so falling orbs can sit between cells. */
  row: number;
  scale: number;
  alpha: number;
}

export interface Ring {
  col: number;
  row: number;
  radius: number;
  alpha: number;
}

export interface FloatText {
  col: number;
  row: number;
  text: string;
  alpha: number;
  lift: number;
}

export interface ChainCounter {
  count: number;
  scale: number;
  alpha: number;
}

export interface StageHooks {
  /** Called when each wave starts popping (sound, haptics). */
  onWave: (wave: Wave, index: number) => void;
}

interface PopTiming {
  delayMs: number;
  popMs: number;
  ringMs: number;
  floatMs: number;
}

const noop = (): void => {};
const FALL_STAGGER_X_MS = 40;
const FALL_STAGGER_Y_MS = 25;
const FADE_OUT_START = 0.7;
const POP_SCALE = 1.4;
const FALL_AFTER_POP = 0.5;

/** Everything that animates: orb sprites, shockwave rings, floating scores. Driven by one TweenRunner. */
export class Stage {
  readonly sprites = new Map<number, Sprite>();
  readonly rings: Ring[] = [];
  readonly floats: FloatText[] = [];
  readonly chain: ChainCounter = { count: 0, scale: 1, alpha: 0 };
  private readonly runner = new TweenRunner();

  get busy(): boolean {
    return !this.runner.idle;
  }

  update(dtMs: number): void {
    this.runner.tick(dtMs);
  }

  /** Snap sprites to a board with no animation. */
  sync(board: Board): void {
    this.reset();
    for (const { x, y, value } of board.entries()) this.addSprite(value.id, value.value, x, y);
  }

  /** New level: orbs drop in from above, column by column. */
  dropIn(board: Board, done: () => void): void {
    this.reset();
    for (const { x, y, value } of board.entries()) {
      const sprite = this.addSprite(value.id, value.value, x, y - board.height - 1);
      const delayMs = x * FALL_STAGGER_X_MS + (board.height - y) * FALL_STAGGER_Y_MS;
      this.animate(sprite, 'row', y, { durationMs: CONFIG.timing.fallMs, delayMs });
    }
    this.runner.whenIdle(done);
  }

  /** Play a resolved tap: waves pop in sequence, survivors fall, then `done` fires. */
  playChain(chain: ChainResult, hooks: StageHooks, done: () => void): void {
    const { waveMs, popMs, ringMs, floatMs, fallMs } = CONFIG.timing;
    chain.waves.forEach((wave, index) => {
      const delayMs = index * waveMs;
      this.at(delayMs, () => {
        this.bumpChain(wave.multiplier);
        hooks.onWave(wave, index);
      });
      for (const pop of wave.pops)
        this.popOrb(pop, wave.multiplier, { delayMs, popMs, ringMs, floatMs });
    });
    const delayMs = chain.waves.length * waveMs + popMs * FALL_AFTER_POP;
    for (const fall of chain.falls) {
      const sprite = this.sprites.get(fall.id);
      if (sprite)
        this.animate(sprite, 'row', fall.toY, {
          durationMs: fallMs,
          delayMs,
          easing: 'easeOutBack',
        });
    }
    this.runner.add({
      from: 1,
      to: 0,
      durationMs: CONFIG.timing.fallMs,
      delayMs: chain.waves.length * waveMs,
      onUpdate: (v) => {
        this.chain.alpha = v;
      },
    });
    this.runner.whenIdle(() => {
      this.chain.count = 0;
      for (const wave of chain.waves) for (const pop of wave.pops) this.sprites.delete(pop.orb.id);
      done();
    });
  }

  /** Run `action` once after `delayMs` of animation time. */
  private at(delayMs: number, action: () => void): void {
    this.runner.add({ from: 0, to: 1, durationMs: 1, delayMs, onUpdate: noop, onDone: action });
  }

  /** Show "CHAIN xN" with a quick pop each time the multiplier grows. */
  private bumpChain(count: number): void {
    this.chain.count = count;
    this.chain.alpha = 1;
    this.chain.scale = 1.35;
    this.runner.add({
      from: 1.35,
      to: 1,
      durationMs: CONFIG.timing.popMs,
      easing: 'easeOutBack',
      onUpdate: (v) => {
        this.chain.scale = v;
      },
    });
  }

  private popOrb(pop: Wave['pops'][number], multiplier: number, t: PopTiming): void {
    const sprite = this.sprites.get(pop.orb.id);
    if (sprite) {
      this.animate(sprite, 'scale', POP_SCALE, { durationMs: t.popMs, delayMs: t.delayMs });
      this.animate(sprite, 'alpha', 0, { durationMs: t.popMs, delayMs: t.delayMs });
    }
    const ring: Ring = { col: pop.pos.x, row: pop.pos.y, radius: 0, alpha: 0 };
    this.rings.push(ring);
    this.runner.add({
      from: 0,
      to: 1,
      durationMs: t.ringMs,
      delayMs: t.delayMs,
      onUpdate: (v) => {
        ring.radius = v;
        ring.alpha = 1 - v;
      },
      onDone: () => this.remove(this.rings, ring),
    });
    const label = multiplier > 1 ? `+${pop.points} x${multiplier}` : `+${pop.points}`;
    const text: FloatText = { col: pop.pos.x, row: pop.pos.y, text: label, alpha: 0, lift: 0 };
    this.floats.push(text);
    this.runner.add({
      from: 0,
      to: 1,
      durationMs: t.floatMs,
      delayMs: t.delayMs,
      onUpdate: (v) => {
        text.lift = v;
        text.alpha = v < FADE_OUT_START ? 1 : (1 - v) / (1 - FADE_OUT_START);
      },
      onDone: () => this.remove(this.floats, text),
    });
  }

  private animate(
    sprite: Sprite,
    prop: 'row' | 'scale' | 'alpha',
    to: number,
    t: { durationMs: number; delayMs: number; easing?: keyof typeof easings },
  ): void {
    this.runner.add({
      from: sprite[prop],
      to,
      durationMs: t.durationMs,
      delayMs: t.delayMs,
      easing: t.easing ?? 'easeOutCubic',
      onUpdate: (value) => {
        sprite[prop] = value;
      },
    });
  }

  private addSprite(id: number, value: number, col: number, row: number): Sprite {
    const sprite: Sprite = { id, value, col, row, scale: 1, alpha: 1 };
    this.sprites.set(id, sprite);
    return sprite;
  }

  private remove<T>(list: T[], item: T): void {
    const index = list.indexOf(item);
    if (index >= 0) list.splice(index, 1);
  }

  private reset(): void {
    this.runner.clear();
    this.sprites.clear();
    this.rings.length = 0;
    this.floats.length = 0;
    this.chain.count = 0;
    this.chain.alpha = 0;
  }
}
