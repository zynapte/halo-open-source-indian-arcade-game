export const CONFIG = {
  cols: 6,
  rows: 7,
  tapsPerLevel: 3,
  minValue: 1,
  maxValue: 9,
  oneChance: 0.08,
  targetMin: 8,
  targetMax: 12,
  /** Level boards are re-rolled until the best plan scores at least this much. */
  minBestPlan: 160,
  maxGenerateAttempts: 24,
  /** Share of the best known 3-tap plan a player must reach, rising with level up to the cap. */
  goalRatioBase: 0.42,
  goalRatioPerLevel: 0.035,
  goalRatioMax: 0.8,
  goalRound: 10,
  /** Share of the best plan (par) that earns the 2nd and 3rd star. */
  starShares: { two: 0.7, three: 0.92 },
  clearBoardBonusPerLevel: 400,
  unusedTapBonus: 150,
  /** Solver pruning: how many candidate taps to explore at each remaining-tap depth. */
  solverBranching: { 3: 42, 2: 14, 1: 42 } as Record<number, number>,
  daily: { seedPrefix: 'chain-reaction' },
  timing: {
    waveMs: 150,
    popMs: 260,
    ringMs: 380,
    fallMs: 320,
    floatMs: 700,
    bannerMs: 1300,
  },
  colors: {
    bg: '#0B0D18',
    bgTop: '#241050',
    neon: '#8B5CF6',
    panel: '#151A2D',
    border: '#2A3150',
    text: '#F4F6FF',
    muted: '#94A0C4',
    accent: '#7C5CFF',
    good: '#34D399',
    warn: '#FFC857',
    bad: '#FF4D6D',
  },
  /** One hue per orb value 1..9. */
  orbHues: [200, 168, 140, 105, 60, 36, 14, 330, 280],
};
