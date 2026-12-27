export type Style = 'safe' | 'normal' | 'slog';

export const CONFIG = {
  oversPerInnings: 5,
  ballsPerOver: 6,
  wickets: 3,
  targetMin: 32,
  targetSpread: 38,
  pages: 199,
  /** Chance (out of 100) of each last digit 0-9. Digit 0 is OUT, 1-6 are runs, 7-9 are dot balls. */
  weights: {
    safe: [6, 24, 22, 14, 7, 4, 3, 7, 7, 6],
    normal: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10],
    slog: [20, 3, 3, 3, 15, 3, 27, 9, 9, 8],
  } as Record<Style, number[]>,
  winBonus: 50,
  perWicketLeft: 15,
  perBallLeft: 2,
  flipMs: 900,
  resultMs: 700,
  colors: {
    bg: '#0A140F',
    bgTop: '#12311F',
    panel: '#13201A',
    border: '#2A4636',
    text: '#F3F8F4',
    muted: '#9DB5A5',
    gold: '#FFC857',
    good: '#34D399',
    bad: '#FF5470',
    paper: '#F4ECD8',
    ink: '#3B2F1E',
  },
};

export const STYLES: { id: Style; label: string; note: string }[] = [
  { id: 'safe', label: 'Safe', note: 'Singles, rarely out' },
  { id: 'normal', label: 'Normal', note: 'Fair odds' },
  { id: 'slog', label: 'Slog', note: 'Sixes or out' },
];
