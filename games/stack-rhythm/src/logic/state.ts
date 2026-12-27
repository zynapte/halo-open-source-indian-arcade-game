import { CONFIG } from '../config';
import { type Axis, type Block, type SliceResult, sliceBlock } from './block';

export interface StackRhythmSaved {
  stack: Block[];
  activeBlock: Block | null;
  axis: Axis;
  direction: -1 | 1;
  bpm: number;
  score: number;
  combo: number;
  bestCombo: number;
  gameOver: boolean;
  mode: string;
  slideProgress?: number;
  cameraY?: number;
}

export class GameState {
  stack: Block[] = [];
  activeBlock: Block | null = null;
  axis: Axis = 'x';
  direction: -1 | 1 = 1;
  slideProgress = 0;
  bpm: number;
  score = 0;
  combo = 0;
  bestCombo = 0;
  gameOver = false;
  cameraTargetY = 0;
  cameraY = 0;

  constructor(
    public mode: string,
    private rng: () => number,
  ) {
    this.bpm = mode === 'rush' ? CONFIG.rushBpm : CONFIG.initialBpm;
    this.initBase();
    this.spawnActive();
  }

  private initBase(): void {
    const base: Block = {
      x: 0,
      z: 0,
      y: 0,
      w: CONFIG.initialSize,
      d: CONFIG.initialSize,
      colorLevel: 0,
    };
    this.stack = [base];
    this.cameraTargetY = 0;
    this.cameraY = 0;
  }

  spawnActive(): void {
    const top = this.stack[this.stack.length - 1]!;
    this.axis = this.stack.length % 2 === 1 ? 'x' : 'z';
    this.slideProgress = this.rng() * 0.5; // Stagger initial slide phase
    const offset = CONFIG.travelDistance;

    this.activeBlock = {
      x: this.axis === 'x' ? top.x - offset : top.x,
      z: this.axis === 'z' ? top.z - offset : top.z,
      y: top.y + 1,
      w: top.w,
      d: top.d,
      colorLevel: this.stack.length,
    };
  }

  /** `dt` is in seconds. */
  update(dt: number): void {
    if (this.gameOver || !this.activeBlock) return;
    const top = this.stack[this.stack.length - 1]!;
    const periodSec = 60 / this.bpm;
    this.slideProgress += dt / periodSec;

    // Ping-pong triangular / sinusoidal oscillation
    const offset = Math.sin(this.slideProgress * Math.PI * 2) * CONFIG.travelDistance;
    if (this.axis === 'x') {
      this.activeBlock.x = top.x + offset;
    } else {
      this.activeBlock.z = top.z + offset;
    }

    // Smooth camera catch-up
    this.cameraTargetY = (this.stack.length - 1) * CONFIG.blockHeight;
    this.cameraY += (this.cameraTargetY - this.cameraY) * Math.min(1, dt * 6);
  }

  drop(): SliceResult {
    if (this.gameOver || !this.activeBlock) {
      return {
        perfect: false,
        placed: this.stack[0]!,
        debris: null,
        debrisAxis: 'x',
        debrisDirection: 1,
        missed: true,
      };
    }
    const top = this.stack[this.stack.length - 1]!;
    const canExpand = this.combo >= CONFIG.comboThreshold;
    const res = sliceBlock(this.activeBlock, top, this.axis, canExpand);

    if (res.missed) {
      this.gameOver = true;
      return res;
    }

    this.handlePlacement(res);
    return res;
  }

  private handlePlacement(res: SliceResult): void {
    if (res.perfect) {
      this.combo++;
      if (this.combo > this.bestCombo) this.bestCombo = this.combo;
      const bonus = CONFIG.scores.perfectBonus * (1 + this.combo * CONFIG.scores.comboMultiplier);
      this.score += Math.round(CONFIG.scores.basePerBlock + bonus);
    } else {
      this.combo = 0;
      this.score += CONFIG.scores.basePerBlock;
    }

    this.stack.push(res.placed);
    this.updateBpm();
    this.spawnActive();
  }

  private updateBpm(): void {
    const base = this.mode === 'rush' ? CONFIG.rushBpm : CONFIG.initialBpm;
    const steps = Math.floor(this.stack.length / CONFIG.blocksPerBpmIncrease);
    this.bpm = Math.min(CONFIG.maxBpm, base + steps * CONFIG.bpmStep);
  }

  serialize(): StackRhythmSaved {
    return {
      stack: this.stack,
      activeBlock: this.activeBlock,
      axis: this.axis,
      direction: this.direction,
      bpm: this.bpm,
      score: this.score,
      combo: this.combo,
      bestCombo: this.bestCombo,
      gameOver: this.gameOver,
      mode: this.mode,
      slideProgress: this.slideProgress,
      cameraY: this.cameraY,
    };
  }

  restore(data: Partial<StackRhythmSaved>): void {
    if (!data) return;
    if (data.stack) this.stack = data.stack;
    Object.assign(this, restoredFields(data), {
      slideProgress: data.slideProgress ?? this.slideProgress,
      cameraY: data.cameraY ?? this.cameraY,
      cameraTargetY: (this.stack.length - 1) * CONFIG.blockHeight,
    });
  }
}

/** Saved scalar fields with defaults for anything missing. */
function restoredFields(data: Partial<StackRhythmSaved>): Partial<GameState> {
  return {
    activeBlock: data.activeBlock ?? null,
    axis: data.axis ?? 'x',
    bpm: data.bpm ?? CONFIG.initialBpm,
    score: data.score ?? 0,
    combo: data.combo ?? 0,
    bestCombo: data.bestCombo ?? 0,
    gameOver: data.gameOver ?? false,
  };
}
