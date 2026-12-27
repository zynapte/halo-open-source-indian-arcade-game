export const CONFIG = {
  /** World width in units; the view scales it to the screen. y grows downward from the top of the canvas. */
  width: 100,
  pig: { w: 22, h: 15, follow: 16, maxSpeed: 260 },
  itemRadius: 3.4,
  lives: 3,
  /** Coins already caught in a row before the multiplier goes up by one (capped at maxCombo). */
  comboEvery: 5,
  maxCombo: 5,
  /** Fall speed in units per second: it climbs with every level the bank fills. */
  fall: { base: 40, perLevel: 4.5, max: 96 },
  /** Time between drops in ms: it shortens with the level. */
  spawn: { base: 760, perLevel: 38, min: 340, jitter: 0.4 },
  hammer: { base: 0.12, perLevel: 0.018, max: 0.3 },
  /** Of the coins that are not hammers. */
  gold: 0.07,
  silver: 0.24,
  points: { copper: 1, silver: 3, gold: 10 },
  /** Coin value the bank needs to fill a level. */
  goal: { base: 12, perLevel: 6 },
  levelBonus: 25,
  maxStep: 50,
  colors: {
    copper: '#E08A3C',
    silver: '#D7DEFF',
    gold: '#FFC83D',
    hammer: '#8A94C8',
    pig: '#FF8FB4',
    pigDark: '#E5638D',
    text: '#FFFFFF',
    muted: '#B4BCFF',
    good: '#34D27B',
  },
} as const;
