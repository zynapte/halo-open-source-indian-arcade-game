export const CONFIG = {
  /** Grid shapes the layout may use. */
  minCols: 2,
  maxCols: 8,
  /** Pairs per level in the endless modes; the last entry repeats. */
  pairsByLevel: [4, 6, 8, 10, 12, 14, 16],
  dailyPairs: 12,
  symbols: 16,
  matchPoints: 100,
  /** Each match in a row adds this much to the multiplier, up to the cap. */
  comboStep: 0.25,
  comboCap: 3,
  clearBonus: 200,
  clearBonusPerLevel: 50,
  perSpareMissPoints: 20,
  extraMisses: 4,
  blitzMs: 90_000,
  blitzMatchMs: 3000,
  blitzMissMs: 2000,
  blitzLevelMs: 5000,
  previewBaseMs: 2800,
  previewPerLevelMs: 200,
  previewMinMs: 1000,
  mismatchHoldMs: 700,
  flipMs: 240,
  colors: {
    bg: '#09061B',
    cardBack: '#2A1F6B',
    cardBackDark: '#150F3A',
    gold: '#E7C46A',
    face: '#FFFBF1',
    text: '#F8F3E6',
    muted: '#A79DC6',
    good: '#3EE0A0',
    bad: '#FF5C7A',
  },
  palette: ['#FF4D6D', '#4DA3FF', '#2EE59D', '#FF9F1C', '#A06BFF', '#14B8D4'],
} as const;

/** Screen timings, in milliseconds. */
export const WAITS = { clear: 1300, over: 900, shake: 420, lowTime: 10_000 } as const;
