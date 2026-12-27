import type { SettingsMap } from '@halo/game-sdk';

/** `system` follows the device; otherwise the player's choice wins. */
export function resolveTheme(
  theme: SettingsMap['theme'],
  deviceIsLight: boolean,
): 'dark' | 'light' {
  if (theme === 'system') return deviceIsLight ? 'light' : 'dark';
  return theme;
}
