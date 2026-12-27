export const CONFIG = {
  cols: 5,
  rows: 7,
  /** Level 1 starts light so new players can get their bearings. */
  initialRows: 2,
  maxSelection: 6,
  /** Weighted pool: small numbers are common so many sums are reachable. */
  tileValues: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9],
  /** Seconds between rising rows. Level 1 is slow; every level shaves off a fixed share. */
  startSpawnMs: 10_000,
  levelSpeedup: 0.87,
  minSpawnMs: 1300,
  timedDurationMs: 60_000,
  timedStartSpawnMs: 4500,
  timedLevelSpeedup: 0.93,
  timedMinSpawnMs: 1600,
  /** Primes to pop for each level up. */
  primesPerLevel: 6,
  levelUpReliefMs: 2500,
  levelUpBonus: 40,
  /** Combo counts that pay a bonus and a breather. */
  comboMilestones: [3, 5, 8, 12, 20],
  milestoneBonus: 10,
  milestoneReliefMs: 800,
  /** The prime collection: popping each one for the first time in a run pays a bonus. */
  collection: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37],
  newPrimeBonus: 15,
  collectionBonus: 250,
  /** Emptying the whole board. */
  clearBonus: 150,
  clearRespawnMs: 700,
  /** A pop within this window of the previous one keeps the combo alive. */
  comboWindowMs: 4500,
  /** A wrong sum costs this much of the next row's delay. */
  invalidPenaltyMs: 700,
  /** Big pops (4+ tiles or a prime of 23+) buy extra time before the next row. */
  reliefMs: 1500,
  reliefMinTiles: 4,
  reliefMinPrime: 23,
  hintsStart: 2,
  hintsMax: 3,
  /** One hint charge earned per this many primes popped. */
  primesPerHint: 8,
  hintSearchSize: 4,
  assistedScoreShare: 0.5,
  /** Rows from the top that count as the danger zone. */
  dangerRows: 2,
  timing: { slideMs: 220, popMs: 260, shakeMs: 360, floatMs: 800 },
  colors: {
    bg: '#0B0B12',
    boardBg: '#13121F',
    tileBg: '#1E1C2E',
    tileBorder: '#322F4A',
    text: '#FFFFFF',
    muted: '#8E8B9E',
    accent: '#FFC857',
    prime: '#00E5A8',
    primeBg: '#053326',
    danger: '#FF3B30',
    selectedBg: '#3A3222',
  },
};
