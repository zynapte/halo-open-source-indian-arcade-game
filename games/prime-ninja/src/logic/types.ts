import type { Point } from '@halo/game-utils';

export type TargetKind = 'number' | 'bomb' | 'freeze' | 'frenzy' | 'shield';

export interface HalfTarget {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  radius: number;
  value: number;
  kind: TargetKind;
  isPrime: boolean;
  isGolden: boolean;
  sliceAngle: number;
  isLeft: boolean;
  alpha: number;
  gravity: number;
}

export interface FlyingTarget {
  id: number;
  value: number;
  kind: TargetKind;
  isPrime: boolean;
  isGolden: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  vRot: number;
  sliced: boolean;
  sliceAngle: number;
  halves: [HalfTarget, HalfTarget] | null;
  peaked: boolean;
  penalized: boolean;
  gravity: number;
}

export interface BladePoint {
  x: number;
  y: number;
  t: number;
}

export interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  alpha: number;
  scale: number;
  lifespanMs: number;
  ageMs: number;
}

export interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  alpha: number;
  lifespanMs: number;
  ageMs: number;
}

export interface WallSplatter {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
  points: Point[];
  lifespanMs: number;
  ageMs: number;
}

export interface PlayerRecord {
  lastPlayedMs: number;
  streakDays: number;
  highestLevel: number;
  totalRuns: number;
}

export type GameStatus = 'playing' | 'gameover';

export interface GameState {
  mode: string;
  seed: string;
  status: GameStatus;
  score: number;
  level: number;
  /** Level the run began on; absent means 1. */
  startLevel?: number;
  levelAnnounceMs: number;
  levelAnnounceTitle: string;
  levelAnnounceSub: string;
  strikes: number;
  /** Strikes that end the run: the lives mode scales it (see `livesFor`). */
  maxStrikes: number;
  shields: number;
  freezeMs: number;
  frenzyMs: number;
  hasComebackBonus: boolean;
  primesCut: number;
  compositesCut: number;
  maxCombo: number;
  timeRemainingMs: number;
  wave: number;
  nextWaveMs: number;
  targets: FlyingTarget[];
  floatingTexts: FloatingText[];
  particles: SplashParticle[];
  splatters: WallSplatter[];
  shakeMagnitude: number;
  shakeTimeMs: number;
  currentStrokePrimes: number;
  currentStrokePoints: number;
}

export type SliceAction =
  | { type: 'prime'; target: FlyingTarget; points: number; combo: number; isGolden: boolean }
  | { type: 'composite'; target: FlyingTarget; factorNote: string; absorbed: boolean }
  | { type: 'bomb'; target: FlyingTarget }
  | { type: 'freeze'; target: FlyingTarget }
  | { type: 'frenzy'; target: FlyingTarget }
  | { type: 'shield'; target: FlyingTarget }
  | { type: 'miss'; target: FlyingTarget; absorbed: boolean };
