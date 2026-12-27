import type { SettingsMap } from '@halo/game-sdk';
import { setLocale } from '../i18n';
import { resolveTheme } from './theme';
import { themeState } from './theme-state.svelte';

const query = '(prefers-color-scheme: light)';
let watching = false;
let current: SettingsMap['theme'] = 'system';

function paintTheme(): void {
  const light = typeof matchMedia === 'function' && matchMedia(query).matches;
  const resolved = resolveTheme(current, light);
  document.documentElement.setAttribute('data-theme', resolved);
  themeState.set(resolved);
}

export function applySettings(settings: SettingsMap): void {
  const root = document.documentElement;
  root.setAttribute('data-reduce-motion', settings.reduce_motion);
  current = settings.theme;
  paintTheme();
  if (!watching && typeof matchMedia === 'function') {
    watching = true;
    matchMedia(query).addEventListener('change', paintTheme);
  }
  void setLocale(settings.language);
}
