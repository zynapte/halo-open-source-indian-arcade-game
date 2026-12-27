export interface LiquidColor {
  id: number;
  name: string;
  fill: string;
  highlight: string;
  shadow: string;
}

export const LIQUID_COLORS: readonly LiquidColor[] = [
  { id: 0, name: 'Crimson', fill: '#EF4444', highlight: '#FCA5A5', shadow: '#991B1B' },
  { id: 1, name: 'Royal Blue', fill: '#3B82F6', highlight: '#93C5FD', shadow: '#1E40AF' },
  { id: 2, name: 'Emerald', fill: '#10B981', highlight: '#6EE7B7', shadow: '#065F46' },
  { id: 3, name: 'Amber Gold', fill: '#F59E0B', highlight: '#FDE68A', shadow: '#92400E' },
  { id: 4, name: 'Amethyst', fill: '#8B5CF6', highlight: '#C4B5FD', shadow: '#5B21B6' },
  { id: 5, name: 'Neon Cyan', fill: '#06B6D4', highlight: '#67E8F9', shadow: '#155E75' },
  { id: 6, name: 'Coral Pink', fill: '#EC4899', highlight: '#F472B6', shadow: '#9D174D' },
  { id: 7, name: 'Lime', fill: '#84CC16', highlight: '#BEF264', shadow: '#3F6212' },
  { id: 8, name: 'Tangerine', fill: '#F97316', highlight: '#FDBA74', shadow: '#9A3412' },
  { id: 9, name: 'Teal', fill: '#14B8A6', highlight: '#5EEAD4', shadow: '#115E59' },
] as const;

/** Storage key of campaign progress, shared with the manifest so the picker reads the same save. */
export const LEVELS_KEY = 'water_sort_progress';

export const CONFIG = {
  tubeCapacity: 4,
  emptyTubes: 2,
  pourDurationMs: 1150,
  tiltAngleDeg: 70,
  liftHeight: 32,
  blitzDurationMs: 180_000,
  blitzBonusTimeMs: 25_000,
  lowTimeMs: 15_000,
  tubeWidth: 56,
  tubeHeight: 195,
  tubeWallWidth: 3.5,
  tubeRimRadius: 8,
  pointsPerCompletedTube: 100,
  pointsPerLevelWon: 500,
  blitzUndos: 3,
  colors: {
    bg: '#0F172A',
    surface: '#1E293B',
    surface2: '#334155',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
    accent: '#06B6D4',
    gold: '#F59E0B',
    danger: '#EF4444',
    glassHighlight: 'rgba(255, 255, 255, 0.22)',
    glassBody: 'rgba(255, 255, 255, 0.06)',
    glassBorder: 'rgba(255, 255, 255, 0.35)',
    cork: '#A27B5C',
  },
} as const;
