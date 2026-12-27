import type { SettingsMap, SettingsService } from '@halo/game-sdk';
import { settingsSet } from './commands';

export const SETTINGS_DEFAULTS: SettingsMap = {
  active_profile_id: '',
  music_volume: 0.7,
  sfx_volume: 1,
  haptics_enabled: true,
  reduce_motion: 'system',
  language: 'system',
  theme: 'system',
  debug_enabled: false,
  first_run_at: 0,
  analytics_enabled: true,
  notify_lives: false,
  notify_push: false,
};

function parseNumber(raw: string | undefined, fallback: number): number {
  const value = raw === undefined ? Number.NaN : Number.parseFloat(raw);
  return Number.isFinite(value) ? value : fallback;
}

function parseTheme(raw: string | undefined): SettingsMap['theme'] {
  return raw === 'dark' || raw === 'light' ? raw : 'system';
}

function parseReduceMotion(raw: string | undefined): SettingsMap['reduce_motion'] {
  return raw === 'on' || raw === 'off' ? raw : 'system';
}

/** Turn the string rows stored in SQLite into typed settings, applying defaults. */
export function parseSettings(raw: Record<string, string>): SettingsMap {
  return {
    active_profile_id: raw['active_profile_id'] ?? SETTINGS_DEFAULTS.active_profile_id,
    music_volume: parseNumber(raw['music_volume'], SETTINGS_DEFAULTS.music_volume),
    sfx_volume: parseNumber(raw['sfx_volume'], SETTINGS_DEFAULTS.sfx_volume),
    haptics_enabled: raw['haptics_enabled'] !== 'false',
    reduce_motion: parseReduceMotion(raw['reduce_motion']),
    language: raw['language'] ?? SETTINGS_DEFAULTS.language,
    theme: parseTheme(raw['theme']),
    debug_enabled: raw['debug_enabled'] === 'true',
    first_run_at: parseNumber(raw['first_run_at'], SETTINGS_DEFAULTS.first_run_at),
    analytics_enabled: raw['analytics_enabled'] !== 'false',
    notify_lives: raw['notify_lives'] === 'true',
    notify_push: raw['notify_push'] === 'true',
  };
}

/** Settings held in memory, written through to `persist` on every change. */
export function createSettingsService(
  initial: SettingsMap,
  persist: (key: string, value: string) => Promise<void> = settingsSet,
): SettingsService {
  const values: SettingsMap = { ...initial };
  const listeners = new Set<() => void>();
  return {
    get: (key) => values[key],
    async set(key, value) {
      values[key] = value;
      await persist(key, String(value));
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
