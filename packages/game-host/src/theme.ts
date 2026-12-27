import type { ThemeTokens } from '@halo/game-sdk';

const DARK_COLORS: ThemeTokens['colors'] = {
  bg: '#0B0B12',
  surface: '#14141F',
  surface2: '#1C1C2B',
  text: '#F5F5FA',
  textMuted: '#9A9AB0',
  success: '#2EE59D',
  warning: '#FFC857',
  danger: '#FF4D6D',
  accent2: '#00E5A8',
};

export function createThemeTokens(accent: string, reducedMotion: boolean): ThemeTokens {
  return { accent, colors: { ...DARK_COLORS }, reducedMotion };
}
