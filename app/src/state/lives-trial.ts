import { appSettings } from './settings.svelte';

/**
 * The first time the app opens on a device the unlimited-lives week starts. A device that already has lives
 * history belongs to an existing player: its week is treated as used up (marked 1, long ago).
 * Returns true only for a brand-new install, the one moment we ask for notification permission.
 */
export async function startTrial(hasHistory: boolean): Promise<boolean> {
  if (appSettings.current.first_run_at !== 0) return false;
  await appSettings.set('first_run_at', hasHistory ? 1 : Date.now());
  return !hasHistory;
}
