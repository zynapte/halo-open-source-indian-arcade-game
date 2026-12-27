import { CONFIG } from '../config';
import { applyGravity, createEmptyGrid, getDropRow, type Grid } from './board';
import { findWords, type WordMatch } from './detector';
import { bestMove, type Hint } from './hint';
import { getLetterPoints, LetterQueue } from './letters';
import { restoredFields, snapshotOf, type WordDropSaved } from './persistence';

export interface ActivePiece {
  letter: string;
  col: number;
  row: number;
  id: string;
}

export interface StepResult {
  locked: boolean;
  wordsCleared: WordMatch[];
  cascadeCount: number;
  gameOver: boolean;
}

export type { WordDropSaved } from './persistence';

export class GameState {
  grid: Grid;
  activePiece: ActivePiece | null = null;
  queue: LetterQueue;
  holdLetter: string | null = null;
  canHold = true;
  score = 0;
  wordsCleared = 0;
  bestWord = '';
  level = 1;
  /** Level the run began on. */
  startLevel = 1;
  timeLeftMs: number = CONFIG.blitzDurationMs;
  gameOver = false;
  won = false;
  /** Hints left; a hint shows the best column for the falling letter. */
  hints: number;
  dropTimer = 0;
  dropInterval: number = CONFIG.initialDropIntervalMs;
  private idCounter = 1;

  constructor(
    public mode: string,
    private rng: () => number,
  ) {
    this.hints = mode === 'blitz' ? CONFIG.hintsBlitz : CONFIG.hintsStart;
    this.grid = createEmptyGrid();
    this.queue = new LetterQueue(this.rng);
    this.spawnPiece();
  }

  private nextId(): string {
    return `t_${Date.now()}_${this.idCounter++}`;
  }

  spawnPiece(): boolean {
    const letter = this.queue.next();
    const col = Math.floor(CONFIG.cols / 2);
    if (this.grid[0]?.[col]) {
      this.gameOver = true;
      return false;
    }
    this.activePiece = { letter, col, row: 0, id: this.nextId() };
    this.canHold = true;
    return true;
  }

  move(dir: -1 | 1): boolean {
    if (!this.activePiece || this.gameOver) return false;
    const nextCol = this.activePiece.col + dir;
    if (nextCol < 0 || nextCol >= CONFIG.cols) return false;
    if (this.grid[this.activePiece.row]?.[nextCol]) return false;
    this.activePiece.col = nextCol;
    return true;
  }

  /** Slide the falling letter toward `col`, stopping at any letter in its way. Returns true if it moved. */
  moveTo(col: number): boolean {
    if (!this.activePiece || this.gameOver) return false;
    const target = Math.min(CONFIG.cols - 1, Math.max(0, col));
    let moved = false;
    while (this.activePiece.col !== target && this.move(target > this.activePiece.col ? 1 : -1))
      moved = true;
    return moved;
  }

  /** Spend a hint: where the falling letter fits best (null when none are left or there is no letter). */
  useHint(): Hint | null {
    if (!this.activePiece || this.gameOver || this.hints <= 0) return null;
    const hint = bestMove(this.grid, this.activePiece.letter);
    if (hint) this.hints -= 1;
    return hint;
  }

  softDrop(): boolean {
    if (!this.activePiece || this.gameOver) return false;
    const nextRow = this.activePiece.row + 1;
    if (nextRow < CONFIG.rows && !this.grid[nextRow]?.[this.activePiece.col]) {
      this.activePiece.row = nextRow;
      this.score += 1;
      return true;
    }
    return false;
  }

  hardDrop(): StepResult {
    if (!this.activePiece || this.gameOver) {
      return { locked: false, wordsCleared: [], cascadeCount: 0, gameOver: this.gameOver };
    }
    const dropRow = getDropRow(this.grid, this.activePiece.col);
    if (dropRow === -1) {
      this.gameOver = true;
      return { locked: false, wordsCleared: [], cascadeCount: 0, gameOver: true };
    }
    const droppedCells = dropRow - this.activePiece.row;
    this.score += Math.max(0, droppedCells * 2);
    this.activePiece.row = dropRow;
    return this.lockPiece();
  }

  swapHold(): boolean {
    if (!this.activePiece || !this.canHold || this.gameOver) return false;
    const currentLetter = this.activePiece.letter;
    if (this.holdLetter) {
      this.activePiece.letter = this.holdLetter;
    } else {
      this.activePiece.letter = this.queue.next();
    }
    this.holdLetter = currentLetter;
    this.canHold = false;
    return true;
  }

  tick(deltaMs: number): StepResult {
    if (this.gameOver) {
      return { locked: false, wordsCleared: [], cascadeCount: 0, gameOver: true };
    }
    if (this.mode === 'blitz') {
      this.timeLeftMs -= deltaMs;
      if (this.timeLeftMs <= 0) {
        this.timeLeftMs = 0;
        this.gameOver = true;
        this.won = true;
        return { locked: false, wordsCleared: [], cascadeCount: 0, gameOver: true };
      }
    }
    this.dropTimer += deltaMs;
    if (this.dropTimer >= this.dropInterval) {
      this.dropTimer = 0;
      if (!this.softDrop()) {
        return this.lockPiece();
      }
    }
    return { locked: false, wordsCleared: [], cascadeCount: 0, gameOver: false };
  }

  private lockPiece(): StepResult {
    if (!this.activePiece) {
      return { locked: false, wordsCleared: [], cascadeCount: 0, gameOver: this.gameOver };
    }
    const { letter, col, row, id } = this.activePiece;
    const pts = getLetterPoints(letter);
    if (!this.grid[row]) this.grid[row] = [];
    this.grid[row]![col] = { id, letter, points: pts };
    this.activePiece = null;

    const { wordsCleared, cascadeCount } = this.resolveWords();
    const spawned = this.spawnPiece();
    return { locked: true, wordsCleared, cascadeCount, gameOver: !spawned || this.gameOver };
  }

  private resolveWords(): { wordsCleared: WordMatch[]; cascadeCount: number } {
    let cascadeCount = 0;
    const allWords: WordMatch[] = [];

    while (cascadeCount < 8) {
      const matches = findWords(this.grid, cascadeCount + 1);
      if (matches.length === 0) break;

      cascadeCount++;
      for (const m of matches) {
        allWords.push(m);
        this.score += m.score;
        this.wordsCleared++;
        if (this.wordsCleared % CONFIG.wordsPerHint === 0) {
          this.hints = Math.min(CONFIG.hintsMax, this.hints + 1);
        }
        if (m.word.length > this.bestWord.length) this.bestWord = m.word;
        this.clearCells(m.cells);
      }

      const { grid } = applyGravity(this.grid);
      this.grid = grid;
      this.updateSpeed();
    }

    return { wordsCleared: allWords, cascadeCount };
  }

  private clearCells(cells: readonly { row: number; col: number }[]): void {
    for (const { row, col } of cells) {
      const line = this.grid[row];
      if (line) line[col] = null;
    }
  }

  updateSpeed(): void {
    if (this.mode === 'marathon') {
      this.level = this.startLevel + Math.floor(this.wordsCleared / 5);
      const dec = ((this.startLevel - 1) * 5 + this.wordsCleared) * CONFIG.speedUpPerWordMs;
      this.dropInterval = Math.max(CONFIG.minDropIntervalMs, CONFIG.initialDropIntervalMs - dec);
    }
  }

  serialize(): WordDropSaved {
    return snapshotOf(this);
  }

  restore(data: Partial<WordDropSaved>): void {
    if (!data) return;
    if (data.grid) this.grid = data.grid;
    if (data.queue) this.queue.restore(data.queue);
    Object.assign(this, restoredFields(data));
    this.updateSpeed();
  }
}
