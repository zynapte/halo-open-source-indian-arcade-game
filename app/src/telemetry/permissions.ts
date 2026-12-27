import { toast } from '@halo/ui';
import { t } from '../i18n';
import { appSettings } from '../state/settings.svelte';
import { setTelemetryEnabled } from './analytics';
import { refreshLifeAlert } from './life-alerts';
import { askNotificationPermission, canNotify, notifyNative } from './native';

/** Turn "a life is back" alerts on or off; turning them on first asks the system for permission. */
export async function setLifeAlerts(on: boolean): Promise<boolean> {
  if (on && !(await askNotificationPermission())) {
    toast.show(t('notify.denied'));
    return false;
  }
  await appSettings.set('notify_lives', on);
  refreshLifeAlert();
  return true;
}

/**
 * On a brand-new install, ask for notification permission once and, when allowed, switch on both alerts
 * ("a life is back" and news). A "no" leaves them off, quietly, and the player can still turn them on in Settings.
 */
export async function enableNotificationsOnInstall(): Promise<void> {
  if (!canNotify()) return;
  if (!(await askNotificationPermission())) return;
  await setLifeAlerts(true);
  await setPush(true);
}

/** Turn push messages (news, events) on or off by joining or leaving the "all" topic. */
export async function setPush(on: boolean): Promise<boolean> {
  if (on && !(await askNotificationPermission())) {
    toast.show(t('notify.denied'));
    return false;
  }
  notifyNative()?.subscribeTopic('all', on);
  await appSettings.set('notify_push', on);
  return true;
}

/** The player's usage-data and crash-report choice. */
export async function setAnalytics(on: boolean): Promise<void> {
  setTelemetryEnabled(on);
  await appSettings.set('analytics_enabled', on);
}
