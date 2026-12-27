export type BrickType = 'regular' | 'hard' | 'reinforced' | 'metal' | 'bomb' | 'powerup';

export type PowerupKind = 'multiball' | 'laser' | 'wide' | 'fireball' | 'shield' | 'slow' | 'life';

export interface Brick {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  type: BrickType;
  hp: number;
  maxHp: number;
  color: string;
  points: number;
  powerup?: PowerupKind;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  fireball: boolean;
  attached: boolean;
  offsetX: number;
}

export interface Paddle {
  x: number;
  y: number;
  w: number;
  h: number;
  targetX: number;
}

export interface PowerupDrop {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: PowerupKind;
}

export interface Laser {
  id: number;
  x: number;
  y: number;
  vy: number;
}

export type GameStatus = 'ready' | 'playing' | 'level_cleared' | 'game_over';

export interface ActiveEffects {
  wideMs: number;
  fireballMs: number;
  laserMs: number;
  slowMs: number;
  shield: boolean;
}

export interface GameStats {
  bricksBroken: number;
  powerupsTaken: number;
  maxStreak: number;
}

export interface GameState {
  mode: string;
  seed: string;
  score: number;
  lives: number;
  /** Most lives this run can hold: the lives mode scales it (the life power-up never goes past it). */
  maxLives: number;
  levelIndex: number;
  status: GameStatus;
  timeMs: number;
  streak: number;
  laserCooldownMs: number;
  paddle: Paddle;
  balls: Ball[];
  bricks: Brick[];
  powerups: PowerupDrop[];
  lasers: Laser[];
  activeEffects: ActiveEffects;
  stats: GameStats;
}

export type GameEvent =
  | { type: 'paddle_hit'; x: number; y: number }
  | { type: 'brick_hit'; brick: Brick; streak: number }
  | { type: 'brick_broken'; brick: Brick; points: number }
  | { type: 'metal_hit'; x: number; y: number }
  | { type: 'bomb_detonated'; x: number; y: number; radius: number }
  | { type: 'powerup_spawned'; drop: PowerupDrop }
  | { type: 'powerup_collected'; kind: PowerupKind }
  | { type: 'laser_fired'; x1: number; x2: number; y: number }
  | { type: 'shield_bounce'; x: number; y: number }
  | { type: 'ball_lost'; livesRemaining: number }
  | { type: 'level_cleared'; level: number; bonus: number }
  | { type: 'game_over'; score: number };
