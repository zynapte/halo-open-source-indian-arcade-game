import { firebaseNative, quietly } from './native';

export type EventParams = Record<string, string | number | boolean>;

/** Firebase event and parameter names: letters, digits and underscores, at most 40 characters. */
const clean = (name: string): string => name.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 40);

/**
 * Record a usage event. The one that answers "which games are played most" is `game_start` with its `game_id`;
 * `game_over` adds how runs went. Does nothing for players who switched usage data off.
 */
export function track(name: string, params: EventParams = {}): void {
  const native = firebaseNative();
  if (!native) return;
  const safe: EventParams = {};
  for (const [key, value] of Object.entries(params)) safe[clean(key)] = value;
  quietly(() => native.logEvent(clean(name), JSON.stringify(safe)));
}

export const trackScreen = (screen: string): void =>
  track('screen_view', { screen_name: screen, screen_class: screen });

/** Track tutorial completion for conversion attribution */
export function trackTutorialComplete(tutorialVersion = '1'): void {
  track('tutorial_complete', { tutorial_version: tutorialVersion });
}

/** Track starting a level or game challenge */
export function trackLevelStart(levelId: string, gameMode = 'arcade'): void {
  track('level_start', { level_id: levelId, game_mode: gameMode });
}

/** Track finishing a level with score and success flag */
export function trackLevelComplete(levelId: string, success: boolean, score?: number): void {
  const params: EventParams = { level_id: levelId, success };
  if (typeof score === 'number' && Number.isFinite(score)) {
    params.score = score;
  }
  track('level_complete', params);
}

/** Track custom game session initialization */
export function trackGameSession(gameMode = 'arcade'): void {
  track('game_session', { game_mode: gameMode });
}

/** Track rewarded ad voluntary request from UI */
export function trackRewardedAdRequested(placement = 'bonus_life'): void {
  track('rewarded_ad_requested', { placement });
}

/** The player's "share usage data and crash reports" choice. */
export function setTelemetryEnabled(on: boolean): void {
  quietly(() => firebaseNative()?.setCollectionEnabled(on));
}

/** Tie events and crashes to the signed-in account (null for guests). Firebase user ids must not be personal data. */
export function setTelemetryUser(uid: string | null): void {
  quietly(() => firebaseNative()?.setUserId(uid ?? ''));
}

export function setTelemetryProperty(name: string, value: string): void {
  quietly(() => firebaseNative()?.setUserProperty(clean(name), value.slice(0, 36)));
}

/** Send uncaught JavaScript errors to Crashlytics, next to the native crashes. */
export function installErrorReporting(): void {
  const send = (message: string, stack: string): void =>
    quietly(() => firebaseNative()?.recordError(message, stack));
  window.addEventListener('error', (e) =>
    send(e.message, e.error instanceof Error ? (e.error.stack ?? '') : ''),
  );
  window.addEventListener('unhandledrejection', (e) => {
    const reason = e.reason as unknown;
    send(
      reason instanceof Error ? reason.message : String(reason),
      reason instanceof Error ? (reason.stack ?? '') : '',
    );
  });
}
