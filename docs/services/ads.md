# Rewarded ads (AdMob)

Rewarded video is shown when a player is out of lives and taps "watch an ad". Android and iOS; other platforms offer no ads.

## How it fits together
- `AdBridge.kt` (Android) asks for consent (Google UMP), then starts the Mobile Ads SDK, preloads a
  rewarded ad, and exposes `window.HaloAds` (`isReady()`, `show(id)`) to the WebView.
- `app/src/ads/admob-provider.ts` wraps that bridge as an `AdProvider`; `main.ts` installs it when
  `window.HaloAds` exists. Callers only use `adService.showRewarded()` and get `true` only if the reward
  was earned.

## Turning ads on for a build
Ads are **off** by default: no "watch an ad" button, no consent form, the ad SDK is never started. One switch,
`HALO_ADMOB=true` in `scripts/publish/.env` or the environment, turns them on:

- Android (`scripts/android-*.sh`, `play-release.sh`): becomes `BuildConfig.ADMOB_ENABLED`; `AdBridge.kt` is installed.
- iOS (`scripts/ios-testflight.sh`): adds the `admob` cargo feature; `AdBridge.swift` is installed.

The page shows the button only when the native app added `window.HaloAds` (`app/src/ads/ad-service.ts`).

### Before turning them on
1. AdMob account and both apps approved; `app-ads.txt` verified.
2. Publish the European (GDPR) consent message in AdMob > Privacy & messaging.
3. Add an iOS `NSUserTrackingUsageDescription` and tracking prompt only if personalised ads are wanted.
4. App Store: update App Privacy answers and set the age rating "advertising" answer to yes.
5. Play: update Data safety; restore the rewarded-ads line in the store descriptions.
6. Test a rewarded ad on a real Android phone and iPhone with a debug build (test ad units).

## IDs
| What | Value | Where |
|---|---|---|
| AdMob app ID | `ca-app-pub-2482047375211238~1877019914` | `AndroidManifest.xml` meta-data |
| Rewarded ad unit (release) | `ca-app-pub-2482047375211238/2107460914` | `build.gradle.kts` release `resValue` |
| Rewarded ad unit (debug) | Google sample `ca-app-pub-3940256099942544/5224354917` | `build.gradle.kts` debug `resValue` |
| iOS app ID | `ca-app-pub-2482047375211238~1441399439` | AdMob |
| iOS rewarded ad unit (release) | `ca-app-pub-2482047375211238/6045336348` | AdMob |

Debug builds use Google's test unit on purpose: never load or tap live ads on your own devices.

## Before release (policy checklist)
- In AdMob, create the **GDPR/UMP consent message** (Privacy & messaging) for this app, otherwise the
  consent form never appears in the EEA/UK.
- Publish a **privacy policy** that names AdMob and link it in the Play listing; fill the Play **Data
  safety** form (advertising ID, device identifiers, ad interaction data).
- Host **app-ads.txt** on the developer website listed in the Play store entry. The file is `docs/store/app-ads.txt`; upload it so it opens at `https://www.zynapte.com/app-ads.txt` (the site root, plain text, no redirect), and set that site as the developer website in Play Console > Store settings. AdMob checks it within a few days (AdMob > Apps > app-ads.txt).
- Rewarded ads must be opt-in: only show after the player taps the button (already true).
- If the app is directed at children, set the child-directed / under-age flags in `AdBridge.kt`
  (`RequestConfiguration`) before release.
- Not compiled in CI yet: build once with `pnpm tauri android build` and test a debug run on a device.
