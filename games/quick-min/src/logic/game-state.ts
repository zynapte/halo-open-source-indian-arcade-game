import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { generateRoundCards, type MathCard } from './math-problem';

export type GameStatus = 'playing' | 'revealing' | 'over';

export interface PickResult {
  correct: boolean;
  points: number;
  bonusMs: number;
  streak: number;
  lowestId: string;
}

export class QuickMinState {
  round: number = 1;
  cards: MathCard[] = [];
  score: number = 0;
  streak: number = 0;
  bestStreak: number = 0;
  lives: number;
  timeLeftMs: number = CONFIG.rushDurationMs;
  roundTimeLeftMs: number = CONFIG.survivalStartRoundMs;
  status: GameStatus = 'playing';
  selectedCardId: string | null = null;
  lastPickResult: PickResult | null = null;
  revealTimerMs = 0;

  constructor(
    public readonly mode: string,
    private readonly rng: Rng,
    /** Survival lives: the lives mode scales `CONFIG.survivalLives`. */
    public readonly maxLives: number = CONFIG.survivalLives,
  ) {
    this.lives = maxLives;
    this.initRound();
  }

  get multiplier(): number {
    return Math.min(1 + Math.floor(this.streak / 3), CONFIG.maxStreakMultiplier);
  }

  get roundDurationForCurrentLevel(): number {
    const dec = (this.round - 1) * CONFIG.survivalSpeedUpPerRoundMs;
    return Math.max(CONFIG.survivalMinRoundMs, CONFIG.survivalStartRoundMs - dec);
  }

  /** Begin a new run higher up the ladder. */
  startAt(round: number): void {
    this.round = round;
    this.initRound();
  }

  initRound(): void {
    // One fork per round, so a resumed run deals the same cards as one that never stopped.
    this.cards = generateRoundCards(this.rng.fork(`round-${this.round}`), this.round);
    this.selectedCardId = null;
    this.lastPickResult = null;
    this.status = 'playing';
    this.revealTimerMs = 0;
    this.roundTimeLeftMs = this.roundDurationForCurrentLevel;
  }

  private handleCorrectPick(): { points: number; bonusMs: number } {
    this.streak += 1;
    if (this.streak > this.bestStreak) this.bestStreak = this.streak;
    const points = CONFIG.pointsPerCorrect * this.multiplier + this.streak * CONFIG.streakBonus;
    this.score += points;
    let bonusMs = 0;
    if (this.mode === 'rush' && this.streak % 5 === 0) {
      bonusMs = CONFIG.rushBonusTimeMs;
      this.timeLeftMs += bonusMs;
    }
    return { points, bonusMs };
  }

  private handleIncorrectPick(): void {
    this.streak = 0;
    if (this.mode === 'survival') {
      this.lives = Math.max(0, this.lives - 1);
    } else if (this.mode === 'rush') {
      this.timeLeftMs = Math.max(0, this.timeLeftMs - 3000);
    }
  }

  private checkGameOverConditions(): boolean {
    if (this.mode === 'survival' && this.lives <= 0) return true;
    if (this.mode === 'daily' && this.round >= CONFIG.dailyRounds) return true;
    return false;
  }

  pick(cardId: string): PickResult | null {
    if (this.status !== 'playing') return null;
    const card = this.cards.find((c) => c.id === cardId);
    if (!card) return null;

    const lowestCard = this.cards.find((c) => c.isLowest) ??
      this.cards[0] ?? { id: '', value: 0, expression: '', isLowest: true };
    const correct = card.isLowest;
    this.selectedCardId = cardId;

    const outcome = correct ? this.handleCorrectPick() : { points: 0, bonusMs: 0 };
    if (!correct) this.handleIncorrectPick();

    const result: PickResult = {
      correct,
      points: outcome.points,
      bonusMs: outcome.bonusMs,
      streak: this.streak,
      lowestId: lowestCard.id,
    };

    this.lastPickResult = result;
    this.status = 'revealing';
    this.revealTimerMs = correct ? CONFIG.revealDelayMs : CONFIG.errorDelayMs;

    if (this.checkGameOverConditions()) {
      this.status = 'over';
    }
    return result;
  }

  private tickRevealing(dtMs: number): boolean {
    this.revealTimerMs -= dtMs;
    if (this.revealTimerMs > 0) return false;
    if (this.checkGameOverConditions()) {
      this.status = 'over';
      return true;
    }
    this.round += 1;
    this.initRound();
    return false;
  }

  private tickTimer(dtMs: number): boolean {
    if (this.mode === 'rush') {
      this.timeLeftMs = Math.max(0, this.timeLeftMs - dtMs);
      if (this.timeLeftMs <= 0) {
        this.status = 'over';
        return true;
      }
    } else if (this.mode === 'survival') {
      this.roundTimeLeftMs -= dtMs;
      if (this.roundTimeLeftMs <= 0) {
        this.handleTimeout();
        if (this.lives <= 0) {
          this.status = 'over';
          return true;
        }
      }
    }
    return false;
  }

  tick(dtMs: number): boolean {
    if (this.status === 'over') return false;
    if (this.status === 'revealing') return this.tickRevealing(dtMs);
    return this.tickTimer(dtMs);
  }

  private handleTimeout(): void {
    this.streak = 0;
    this.lives = Math.max(0, this.lives - 1);
    const lowestCard = this.cards.find((c) => c.isLowest) ??
      this.cards[0] ?? { id: '', value: 0, expression: '', isLowest: true };
    this.selectedCardId = null;
    this.lastPickResult = {
      correct: false,
      points: 0,
      bonusMs: 0,
      streak: 0,
      lowestId: lowestCard.id,
    };
    this.status = 'revealing';
    this.revealTimerMs = CONFIG.errorDelayMs;
  }
}
