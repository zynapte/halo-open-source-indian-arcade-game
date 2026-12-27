import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { getLevelConfig } from './levels';
import { applyPour, generatePuzzle, isPuzzleSolved, isTubeCompleted } from './puzzle';
import type { PourMove, TubeState } from './types';

export interface GameSnapshot {
  readonly tubes: TubeState[];
  readonly moves: number;
  readonly score: number;
  readonly level: number;
  readonly mode: string;
  /** Score when the level began; missing in older saves. */
  readonly levelStartScore?: number;
}

export class WaterSortGameLogic {
  tubes: TubeState[] = [];
  moves = 0;
  score = 0;
  level = 1;
  history: { tubes: TubeState[]; move: PourMove; score: number }[] = [];
  /** Restarting a level goes back to this, so its tubes cannot be scored twice. */
  private levelStartScore = 0;
  won = false;

  constructor(public readonly mode: string) {}

  initLevel(level: number, rng: Rng): void {
    if (level === this.level) this.score = this.levelStartScore;
    else this.levelStartScore = this.score;
    this.level = level;
    this.moves = 0;
    this.history = [];
    this.won = false;
    const config = getLevelConfig(level);
    this.tubes = generatePuzzle(config, rng);
  }

  initCustom(tubes: TubeState[]): void {
    this.tubes = tubes.map((t) => ({ ...t, segments: [...t.segments] }));
    this.moves = 0;
    this.history = [];
    this.won = isPuzzleSolved(this.tubes);
  }

  pour(fromId: number, toId: number): PourMove | null {
    if (this.won) return null;
    const result = applyPour(this.tubes, fromId, toId);
    if (!result) return null;

    this.history.push({
      tubes: this.tubes,
      move: result.move,
      score: this.score,
    });

    this.tubes = result.tubes;
    this.moves++;

    const dest = this.tubes.find((t) => t.id === toId);
    if (dest && isTubeCompleted(dest)) {
      this.score += CONFIG.pointsPerCompletedTube;
    }

    if (isPuzzleSolved(this.tubes)) {
      this.won = true;
      this.score += CONFIG.pointsPerLevelWon;
    }

    return result.move;
  }

  undo(): boolean {
    if (this.history.length === 0 || this.won) return false;
    const last = this.history.pop()!;
    this.tubes = last.tubes;
    this.score = last.score;
    return true;
  }

  completedCount(): number {
    return this.tubes.filter(isTubeCompleted).length;
  }

  serialize(): GameSnapshot {
    return {
      tubes: this.tubes.map((t) => ({ ...t, segments: [...t.segments] })),
      moves: this.moves,
      score: this.score,
      level: this.level,
      mode: this.mode,
      levelStartScore: this.levelStartScore,
    };
  }

  restore(snapshot: GameSnapshot): void {
    this.tubes = snapshot.tubes.map((t) => ({ ...t, segments: [...t.segments] }));
    this.moves = snapshot.moves;
    this.score = snapshot.score;
    this.levelStartScore = snapshot.levelStartScore ?? snapshot.score;
    this.level = snapshot.level;
    this.history = [];
    this.won = isPuzzleSolved(this.tubes);
  }
}
