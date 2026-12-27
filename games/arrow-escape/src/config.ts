import type { Direction } from './logic/types';

export interface ArrowTone {
  readonly fill: string;
  readonly bevel: string;
  readonly shadow: string;
  readonly glow: string;
}

/** Storage key of campaign progress, shared with the manifest so the picker reads the same save. */
export const LEVELS_KEY = 'arrow_escape_levels';

export const FONTS = {
  display: '"Space Grotesk", system-ui, sans-serif',
  body: '"Plus Jakarta Sans", system-ui, sans-serif',
} as const;

export const DIR_ANGLE: Readonly<Record<Direction, number>> = {
  right: 0,
  down: Math.PI / 2,
  left: Math.PI,
  up: -Math.PI / 2,
};

export const PALETTE = {
  bgTop: '#13141F',
  bgBottom: '#070912',
  bgRadial: 'rgba(6, 182, 212, 0.22)',
  dotColors: ['#CBAC55', '#8F6FCC', '#57CB91', '#CB7D64'] as readonly string[],
  hudBg: 'rgba(255, 255, 255, 0.08)',
  hudBorder: 'rgba(255, 255, 255, 0.14)',
  badgeBg: 'rgba(255, 255, 255, 0.10)',
  buttonBg: 'rgba(255, 255, 255, 0.07)',
  buttonActiveBg: 'rgba(6, 182, 212, 0.24)',
  buttonDisabledBg: 'rgba(255, 255, 255, 0.03)',
  buttonBorder: 'rgba(255, 255, 255, 0.13)',
  textPrimary: '#F8FAFC',
  textMuted: '#94A3B8',
  accent: '#06B6D4',
  hintGold: '#FBBF24',
  success: '#10B981',
  danger: '#FB7185',
  warning: '#F59E0B',
  arrowTones: [
    { fill: '#F43F5E', bevel: '#FDA4AF', shadow: '#9F1239', glow: 'rgba(244, 63, 94, 0.42)' }, // Rose Pink
    { fill: '#FBBF24', bevel: '#FEF08A', shadow: '#B45309', glow: 'rgba(251, 191, 36, 0.42)' }, // Gold Yellow
    { fill: '#FB923C', bevel: '#FED7AA', shadow: '#C2410C', glow: 'rgba(251, 146, 60, 0.42)' }, // Sunset Orange
    { fill: '#34D399', bevel: '#A7F3D0', shadow: '#047857', glow: 'rgba(52, 211, 153, 0.42)' }, // Mint Green
    { fill: '#38BDF8', bevel: '#BAE6FD', shadow: '#0284C7', glow: 'rgba(56, 189, 248, 0.42)' }, // Sky Blue
    { fill: '#A78BFA', bevel: '#DDD6FE', shadow: '#6D28D9', glow: 'rgba(167, 139, 250, 0.42)' }, // Lavender Violet
    { fill: '#22D3EE', bevel: '#CFFAFE', shadow: '#0E7490', glow: 'rgba(34, 211, 238, 0.42)' }, // Electric Cyan
  ] as readonly ArrowTone[],
} as const;

export const TIMING = {
  maxDtMs: 50,
  escapeDurationSec: 0.5,
  wiggleDurationSec: 0.32,
  hintDurationSec: 2.4,
  winDelaySec: 0.85,
  blitzStartMs: 180_000,
  blitzBonusMs: 9_000,
  maxLives: 3,
  hudTopOffset: 8,
  hudHeight: 64,
  bottomMargin: 16,
  buttonSize: 44,
} as const;

export const SFX = {
  tapFreq: 520,
  escapeBaseFreq: 440,
  escapeStepFreq: 55,
  blockedLowFreq: 140,
  undoFreq: 330,
  hintFreq: 660,
  guideFreq: 490,
  winNotes: [523.25, 659.25, 783.99, 1046.5] as readonly number[],
  gameOverNotes: [311.13, 277.18, 220] as readonly number[],
} as const;

export type KeyAction = 'hint' | 'guide' | 'undo' | 'reset';

export const KEY_ACTIONS: Readonly<Record<string, KeyAction>> = {
  h: 'hint',
  H: 'hint',
  g: 'guide',
  G: 'guide',
  z: 'undo',
  Z: 'undo',
  Backspace: 'undo',
  r: 'reset',
  R: 'reset',
};
