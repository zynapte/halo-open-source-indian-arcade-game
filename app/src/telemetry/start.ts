import { appSettings } from '../state/settings.svelte';
import { installErrorReporting, setTelemetryEnabled, setTelemetryProperty } from './analytics';
import { installLifeAlerts } from './life-alerts';
import { notifyNative, quietly } from './native';

/** Switch on usage analytics, crash reporting and notifications as the app starts (all optional, all quiet when absent). */
export function startTelemetry(): void {
  setTelemetryEnabled(appSettings.current.analytics_enabled);
  setTelemetryProperty('language', appSettings.current.language);
  installErrorReporting();
  installLifeAlerts();
  if (appSettings.current.notify_push) quietly(() => notifyNative()?.subscribeTopic('all', true));
}
