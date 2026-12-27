export const CONFIG = {
  cols: 5,
  rows: 9,
  spawnCol: 1,
  nextCount: 2,
  startTarget: 16,
  targetFactor: 2,
  /** Every N pieces locked raises the level (and the speed). */
  piecesPerLevel: 10,
  /** Highest number on a falling tile grows by one every N pieces. */
  piecesPerNumberStep: 12,
  startMaxNumber: 3,
  maxNumber: 9,
  operatorChance: 0.14,
  /** Weights for ×2, ÷2 and +1 operator tiles. */
  operatorWeights: { mul2: 3, div2: 2, add1: 2 },
  gravityMs: [900, 800, 700, 610, 530, 450, 380, 320, 260, 210, 170, 140],
  softDropFactor: 18,
  minSoftDropMs: 20,
  lockDelayMs: 350,
  maxLockResets: 6,
  dasMs: 150,
  arrMs: 55,
  flickDropVelocity: 0.7,
  scores: { softDrop: 1, hardDrop: 2, cashOut: 2 },
  timing: { stepMs: 260, popMs: 220, slideMs: 200 },
  colors: {
    bg: '#0A0C16',
    bgTop: '#13204A',
    board: '#0F1424',
    grid: 'rgba(255,255,255,0.05)',
    border: '#2A3358',
    text: '#F4F6FF',
    muted: '#94A0C4',
    accent: '#38BDF8',
    gold: '#FFC857',
    good: '#34D399',
    bad: '#FF4D6D',
  },
};

export function gravityFor(level: number): number {
  const index = Math.min(Math.max(1, level) - 1, CONFIG.gravityMs.length - 1);
  return CONFIG.gravityMs[index] ?? 900;
}
