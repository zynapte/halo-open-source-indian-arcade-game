export type ColorIndex = 0 | 1 | 2 | 3;

export type ObstacleType = 'single-ring' | 'double-ring' | 'cross' | 'bars';

export interface Obstacle {
  id: number;
  type: ObstacleType;
  x: number;
  y: number;
  angle: number;
  rotSpeed: number;
  radius: number;
  thickness: number;
  hasStar: boolean;
  hasSwitcher: boolean;
  switcherY: number;
  passedStar: boolean;
  passedSwitcher: boolean;
  colorOffset: number;
  barOffset?: number;
  barSpeed?: number;
}

export interface Player {
  x: number;
  y: number;
  vy: number;
  color: ColorIndex;
  alive: boolean;
}

export interface StepEvents {
  jumped: boolean;
  starCollected: boolean;
  colorSwitched: boolean;
  newColor?: ColorIndex;
  shattered: boolean;
}

export interface DashState {
  player: Player;
  obstacles: Obstacle[];
  score: number;
  starsCollected: number;
  highestY: number;
  cameraY: number;
  gameOver: boolean;
  hasStarted: boolean;
  nextObstacleIndex: number;
}
