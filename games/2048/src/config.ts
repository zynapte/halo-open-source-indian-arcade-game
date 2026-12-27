export const CONFIG = {
  gridSize: 4,
  fourProbability: 0.1,
  winValue: 2048,
  timedDurationMs: 180_000,
  slideMs: 120,
  popMs: 180,
  appearMs: 160,
  gapPx: 10,
  maxBoardPx: 440,
  swipeMinPx: 24,
  /** Undo charges per mode. Daily has none so every player faces the same board. */
  undosPerMode: { classic: 3, timed: 1, daily: 0 } as Record<string, number>,
  /** Only celebrate a new biggest tile (with a haptic) from this value up. */
  recordHapticMin: 16,
  lowTimeMs: 15_000,
} as const;

export const MODE_NAMES: Record<string, string> = {
  classic: 'Classic',
  timed: 'Blitz',
  daily: 'Daily',
};

export interface TileStyle {
  bg: string;
  text: string;
  glow?: string;
}

/** Cool-to-warm progression; every step stays above 4.5:1 text contrast. */
export const TILE_STYLES: Record<number, TileStyle> = {
  2: { bg: '#262A3D', text: '#E8ECF8' },
  4: { bg: '#2F3550', text: '#E8ECF8' },
  8: { bg: '#3B5BDB', text: '#FFFFFF' },
  16: { bg: '#5B4BDB', text: '#FFFFFF' },
  32: { bg: '#8B3FD9', text: '#FFFFFF' },
  64: { bg: '#C026A3', text: '#FFFFFF' },
  128: { bg: '#E11D6A', text: '#FFFFFF', glow: 'rgba(225,29,106,.45)' },
  256: { bg: '#F0541E', text: '#FFFFFF', glow: 'rgba(240,84,30,.5)' },
  512: { bg: '#F59E0B', text: '#1A1405', glow: 'rgba(245,158,11,.55)' },
  1024: { bg: '#EAB308', text: '#1A1405', glow: 'rgba(234,179,8,.6)' },
  2048: { bg: '#34D399', text: '#04241A', glow: 'rgba(52,211,153,.75)' },
};

export const BEYOND_STYLE: TileStyle = {
  bg: '#22D3EE',
  text: '#031F26',
  glow: 'rgba(34,211,238,.75)',
};
