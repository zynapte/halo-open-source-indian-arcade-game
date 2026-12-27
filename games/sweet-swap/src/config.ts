/** Storage key of journey progress, shared with the manifest so the picker reads the same save. */
export const LEVELS_KEY = 'sweet_swap_levels';

export const CONFIG = {
  cols: 8,
  rows: 8,
  kinds: 6,
  classicMoves: 30,
  dailyMoves: 25,
  timedMs: 60_000,
  leftoverMovePoints: 40,
  levelClearPoints: 150,
  pointsPerCandy: 10,
  specialCreateBonus: 30,
  specialFireBonus: 20,
  hintAfterMs: 5000,
  timing: { swapMs: 160, clearMs: 220, fallMsPerRow: 90, fallMinMs: 160, popupMs: 800 },
  colors: {
    bg: '#0B0B12',
    boardBg: '#15131F',
    cell: '#1D1A2B',
    text: '#FFFFFF',
    muted: '#8E8B9E',
    accent: '#FF5FA2',
    /** Spaced around the colour wheel; the first four (used on early levels) are the easiest to tell apart. */
    kinds: ['#FF4F7B', '#FFB020', '#38B6FF', '#22D69A', '#A268FF', '#FF7A45'],
  },
} as const;
