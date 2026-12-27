export const GAME_COLORS = {
  background: '#0F172A',
  surface: '#1E293B',
  floorAlt: '#243247',
  gridLine: '#334155',
  wallTop: '#475569',
  wallSide: '#334155',
  wallBorder: '#64748B',
  digitTop: '#F59E0B',
  digitSide: '#B45309',
  digitHighlight: '#FCD34D',
  digitText: '#0F172A',
  opTop: '#06B6D4',
  opSide: '#0E7490',
  opHighlight: '#67E8F9',
  opText: '#0F172A',
  goalChest: '#10B981',
  goalChestDark: '#047857',
  goalLocked: '#64748B',
  billyBody: '#38BDF8',
  billySide: '#0284C7',
  billyVisor: '#F8FAFC',
  billyPupil: '#0F172A',
  goldSpark: '#FBBF24',
  textPrimary: '#F8FAFC',
  textMuted: '#94A3B8',
} as const;

export const GAME_TIMINGS = {
  moveDurationSec: 0.12,
  bustFlashSec: 0.28,
  shakeDurationSec: 0.24,
  chestBounceSec: 0.45,
  blitzDurationSec: 180,
  blinkIntervalSec: 3.4,
  blinkDurationSec: 0.14,
} as const;

export const AUDIO_FREQS = {
  step: 220,
  stepMs: 32,
  push: 320,
  pushMs: 60,
  thud: 110,
  thudMs: 90,
  undo: 260,
  undoMs: 45,
  bustChord: [523, 659, 784, 1046] as number[],
  bustStepMs: 90,
  winChord: [587, 740, 880, 1175] as number[],
  winStepMs: 110,
} as const;

export const STORAGE_KEYS = {
  campaignProgress: 'bbb_campaign_v1',
} as const;

/** Storage key of campaign progress, shared with the manifest so the picker reads the same save. */
export const LEVELS_KEY = 'sum_shover_levels';

export const SCORING = {
  minSwipePx: 20,
  roomWinBase: 500,
  roomWinParMult: 10,
  roomMinScore: 100,
  blitzBustScore: 100,
  blitzRoomBonus: 250,
  blitzTimeBonus: 10,
  blitzMovePar: 15,
} as const;

export const KEY_ACTIONS: Record<string, 'up' | 'down' | 'left' | 'right' | 'undo' | 'reset'> = {
  arrowup: 'up',
  keyw: 'up',
  w: 'up',
  arrowdown: 'down',
  keys: 'down',
  s: 'down',
  arrowleft: 'left',
  keya: 'left',
  a: 'left',
  arrowright: 'right',
  keyd: 'right',
  d: 'right',
  keyz: 'undo',
  z: 'undo',
  backspace: 'undo',
  keyr: 'reset',
  r: 'reset',
};
