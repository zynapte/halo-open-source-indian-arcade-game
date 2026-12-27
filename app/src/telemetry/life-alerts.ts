import { registry } from '../registry';
import { t } from '../i18n';
import { appLives } from '../state/lives.svelte';
import { appSettings } from '../state/settings.svelte';
import { notifyNative } from './native';

const LIFE_ALERT_ID = 101;

/** When the first empty game gets a life back, or null if no game is empty (or the unlimited week is on). */
export function nextRestoreAt(now: number): number | null {
  let soonest: number | null = null;
  for (const { manifest } of registry) {
    if (manifest.status !== 'live' || manifest.debugOnly) continue;
    const view = appLives.view(manifest.id);
    if (view.unlimited || view.lives > 0 || view.nextInMs === null) continue;
    const at = now + view.nextInMs;
    if (soonest === null || at < soonest) soonest = at;
  }
  return soonest;
}

/** Schedule (or cancel) the "a life is back" notification to match the lives the player has right now. */
export function refreshLifeAlert(): void {
  const native = notifyNative();
  if (!native) return;
  const at = appSettings.current.notify_lives ? nextRestoreAt(Date.now()) : null;
  if (at === null) native.cancel(LIFE_ALERT_ID);
  else native.schedule(LIFE_ALERT_ID, at, 'Nukkad Arcade', t('notify.lifeBack'));
}

/** Plan the alert as the app goes to the background; drop it when the player comes back. */
export function installLifeAlerts(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) refreshLifeAlert();
    else notifyNative()?.cancel(LIFE_ALERT_ID);
  });
}
