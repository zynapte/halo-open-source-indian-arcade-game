/** Storage key of campaign progress, shared with the manifest so the picker reads the same save. */
export const LEVELS_KEY = 'brick_breaker_levels';

export const CONFIG = {
  viewWidth: 440,
  paddle: {
    baseWidth: 96,
    wideWidth: 136,
    height: 18,
    speed: 560,
  },
  ball: {
    radius: 8,
    baseSpeed: 300,
    speedStepPerLevel: 25,
    maxSpeed: 520,
    fireballDurationMs: 8000,
    slowSpeedFactor: 0.75,
  },
  grid: {
    cols: 8,
    brickWidth: 47,
    brickHeight: 26,
    gapX: 5,
    gapY: 6,
    startY: 76,
  },
  laser: {
    durationMs: 9000,
    fireIntervalMs: 380,
    speed: 520,
    width: 4,
    height: 12,
  },
  powerup: {
    dropRate: 0.28,
    fallSpeed: 140,
    radius: 15,
    wideDurationMs: 11000,
    slowDurationMs: 9000,
  },
  lives: {
    starting: 3,
    max: 5,
  },
  colors: {
    bg: '#0A0C16',
    wall: '#1E2438',
    shield: '#10B981',
    paddle: '#06B6D4',
    paddleAccent: '#67E8F9',
    ball: '#F8FAFC',
    ballGlow: '#38BDF8',
    fireball: '#F97316',
    laser: '#EF4444',
  },
} as const;

/** Play-field height in field units. The field is as wide as `viewWidth` and as tall as the screen allows. */
export const FIELD = { height: 760 };

export const paddleTop = (): number => FIELD.height - 70;

export function calcBrickX(col: number, totalCols: number): number {
  const totalW = totalCols * CONFIG.grid.brickWidth + (totalCols - 1) * CONFIG.grid.gapX;
  const startX = (CONFIG.viewWidth - totalW) / 2;
  return startX + col * (CONFIG.grid.brickWidth + CONFIG.grid.gapX);
}

export function parseDirectionKey(k: string): number {
  if (k === 'arrowleft' || k === 'a') return -1;
  if (k === 'arrowright' || k === 'd') return 1;
  return 0;
}

export function isLaunchKey(k: string): boolean {
  return k === ' ' || k === 'arrowup' || k === 'w';
}
