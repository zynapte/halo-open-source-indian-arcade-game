import { describe, expect, it, vi } from 'vitest';
import { createSettingsService, parseSettings, SETTINGS_DEFAULTS } from '../src/tauri/settings';

describe('parseSettings', () => {
  it('returns the documented defaults for an empty database', () => {
    expect(parseSettings({})).toEqual(SETTINGS_DEFAULTS);
    expect(SETTINGS_DEFAULTS).toMatchObject({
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
  });

  it('reads the first-run time and ignores junk', () => {
    expect(parseSettings({ first_run_at: '1700000000000' }).first_run_at).toBe(1700000000000);
    expect(parseSettings({ first_run_at: 'soon' }).first_run_at).toBe(0);
  });

  it('shares usage data by default and keeps notifications off until the player opts in', () => {
    const fresh = parseSettings({});
    expect([fresh.analytics_enabled, fresh.notify_lives, fresh.notify_push]).toEqual([
      true,
      false,
      false,
    ]);
    const set = parseSettings({
      analytics_enabled: 'false',
      notify_lives: 'true',
      notify_push: 'true',
    });
    expect([set.analytics_enabled, set.notify_lives, set.notify_push]).toEqual([false, true, true]);
  });

  it('accepts a stored theme and ignores junk', () => {
    expect(parseSettings({ theme: 'light' }).theme).toBe('light');
    expect(parseSettings({ theme: 'dark' }).theme).toBe('dark');
    expect(parseSettings({ theme: 'neon' }).theme).toBe('system');
  });

  it('parses stored strings into typed values', () => {
    const parsed = parseSettings({
      music_volume: '0.25',
      haptics_enabled: 'false',
      reduce_motion: 'on',
      debug_enabled: 'true',
    });
    expect(parsed).toMatchObject({
      music_volume: 0.25,
      haptics_enabled: false,
      reduce_motion: 'on',
      debug_enabled: true,
    });
  });

  it('falls back to defaults for corrupt values', () => {
    const parsed = parseSettings({ music_volume: 'loud', reduce_motion: 'maybe' });
    expect(parsed.music_volume).toBe(SETTINGS_DEFAULTS.music_volume);
    expect(parsed.reduce_motion).toBe('system');
  });
});

describe('createSettingsService', () => {
  it('persists as strings and notifies subscribers', async () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const service = createSettingsService({ ...SETTINGS_DEFAULTS }, persist);
    const listener = vi.fn();
    const unsubscribe = service.subscribe(listener);
    await service.set('sfx_volume', 0.4);
    expect(service.get('sfx_volume')).toBe(0.4);
    expect(persist).toHaveBeenCalledWith('sfx_volume', '0.4');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    await service.set('haptics_enabled', false);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
