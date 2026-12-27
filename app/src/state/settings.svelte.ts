import type { SettingsMap, SettingsService } from '@halo/game-sdk';
import { applySettings } from '../boot/apply-settings';

const settingsMap = $state<SettingsMap>({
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
});

let serviceRef: SettingsService | null = null;

function copyFrom(service: SettingsService): void {
  const next = {} as SettingsMap;
  (Object.keys(settingsMap) as (keyof SettingsMap)[]).forEach((key) =>
    Object.assign(next, { [key]: service.get(key) }),
  );
  Object.assign(settingsMap, next);
  applySettings(settingsMap);
}

export const appSettings = {
  get current(): SettingsMap {
    return settingsMap;
  },
  /** Load persisted values and apply them before the first render. */
  init(service: SettingsService): void {
    serviceRef = service;
    copyFrom(service);
    service.subscribe(() => copyFrom(service));
  },
  async set<K extends keyof SettingsMap>(key: K, value: SettingsMap[K]): Promise<void> {
    if (!serviceRef) return;
    await serviceRef.set(key, value);
  },
};
