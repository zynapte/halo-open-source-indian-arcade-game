# Firebase: sign-in, leaderboards, coin sync, analytics, crash reports and notifications

Nukkad Arcade is **offline-first**. Every game, coin, life and XP works without an account and without a network.
Firebase is an optional layer. A build without Firebase settings behaves exactly like a guest build and nothing is sent.

| Part | What it gives you | Needs a player account? |
|---|---|---|
| Authentication (Google, Apple) | accounts | n/a |
| Firestore | online per-game and central leaderboards, coin sync | yes |
| Analytics | usage events, including **which games are played most** | no (anonymous) |
| Crashlytics | native, Rust and JavaScript crash reports | no |
| Cloud Messaging (push) | news and event notifications to everyone, or a group | no |
| Life-restore alerts | a local "A life is back" notification, scheduled on the phone | no (no Firebase needed) |

Players control two things in **Settings > Notifications and privacy**: share usage data and crash reports (on by
default, switchable off), and the two notification toggles (off until they opt in).

---

## Step by step

### 1. Create the Firebase project
1. Open <https://console.firebase.google.com> > **Add project**. Name it (for example `halo-arcade`).
2. Keep **Google Analytics** enabled when asked (Analytics and Crashlytics need it). Pick or create an Analytics account.

### 2. Register the Android app
1. Project overview > **Add app > Android**. Package name: `com.zynapte.halo`. Nickname: Nukkad Arcade Android.
2. Add the **SHA-1 and SHA-256 fingerprints** (needed for Google sign-in). Get them with:
   - debug key: `keytool -list -v -keystore scripts/publish/android/debug.keystore -alias androiddebugkey -storepass android`
   - upload key: `keytool -list -v -keystore scripts/publish/android/halo-upload.jks -alias upload`
   - Play app-signing key: Play Console > your app > **Test and release > App integrity > App signing**.
3. Download **`google-services.json`** and save it as `scripts/publish/firebase/google-services-halo.json` (the whole
   `scripts/publish/` folder is git-ignored). The release scripts copy it to `src-tauri/gen/android/app/google-services.json`
   (also ignored) and fill the web settings in step 3 from it. To build by hand, copy it there yourself.
   It is git-ignored. With the file present the build turns on Analytics, Crashlytics and Messaging by itself;
   without it those parts do nothing.

### 3. Web app config (sign-in and online leaderboards)
1. Project overview > **Add app > Web**. Copy the config values.
2. Put them in `scripts/publish/.env` (git-ignored; the commented lines are already there):
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   ```
   These identify the project and are not secrets; the security rules protect the data.

### 4. Authentication
1. Console > **Build > Authentication > Get started > Sign-in method**. Enable **Google** (set a support email).
2. Open the Google provider > **Web SDK configuration** and copy the **Web client ID**. Add it to `.env`:
   `HALO_GOOGLE_WEB_CLIENT_ID=...apps.googleusercontent.com`. Without it the Google button stays hidden.
3. (iOS) Enable **Apple** and follow Firebase's Apple instructions (Services ID, key); see "iOS" below.

### 5. Firestore (leaderboards and coins) and the security rules
1. Console > **Build > Firestore Database > Create database**. Choose **production mode** (locked) and a region near
   your players (it cannot be changed later).
2. Install the tools once: `npm i -g firebase-tools`, then `firebase login`.
3. Point the repo at your project: `cd firebase && firebase use --add` (pick the project, alias `default`).
4. Deploy the rules: `pnpm --filter @halo/firebase deploy:rules` (deploys `firestore.rules` and `firestore.indexes.json`). Check them in Console > Firestore > **Rules** (the published copy should match the file).
5. If the console asks for an index when you open a leaderboard, click its link (or add it to
   `firebase/firestore.indexes.json` and redeploy). The queries sort by `value` and `xp` on one collection each,
   which Firestore indexes automatically, so none should be needed.
6. (Recommended) **App Check**: Console > **Build > App Check > Apps > Android > Play Integrity**, then enforce it
   for Firestore once the Play build is live. This blocks calls that do not come from your signed app.
7. Nukkad Arcade does not use Cloud Storage; do not click Get started on it. If you ever turn it on, add `"storage": {"rules": "storage.rules"}`
   back to `firebase/firebase.json` (the file denies everything) and deploy it.

**What the rules enforce (strict, deny by default)**
- Only players signed in with Google or Apple can read or write. Guests and anonymous sessions are refused.
- Only four paths exist: `users/{uid}` (private coins), `boards/{game__mode}/entries/{uid}`, `central/{uid}`.
  Every other path is closed.
- You can only write documents whose id is your own uid. You can delete your own data, nobody else's.
- Every write is validated: exact field list, types, ranges, text length and characters (no markup), board
  name format, and `updatedAt` must be the server time.
- Scores and totals only improve: a board entry is replaced only by a better value, and `xp`, `runs`, `coins.earned`
  and `coins.spent` never shrink. One write can grow a total only by a bounded amount, spent can never exceed earned,
  and a document can change at most once every 2 seconds.
- Lists are limited to 50 documents and `users` cannot be listed, so nobody can scrape the database.

**Test the rules** (needs Java 21+ and no network): `pnpm --filter @halo/firebase test:rules` starts the Firestore
emulator and runs `firebase/tests/rules.test.ts` (19 checks: guests, other players, cheating attempts, bad data,
rate limits, bounded lists). Run it before every rules deploy.

### Remote switches: turn login or leaderboards off from the console
Nukkad Arcade reads two **Remote Config** parameters, so you can pause sign-in or the online leaderboards without shipping an
update. Both default to on.
1. Console > **Release & Monitor > Remote Config > Create configuration**.
2. Add parameter `login_enabled` (type **Boolean**, default `true`) and parameter `leaderboard_enabled` (Boolean, default `true`).
3. To pause one, set it to `false` and **Publish changes**.
   - `login_enabled = false`: the Sign in buttons are replaced by a short "paused" note. Players already signed in stay
     signed in; guests are unaffected.
   - `leaderboard_enabled = false`: no scores are sent or read online, and the online board shows a "paused" note. Local
     leaderboards, coins and everything else keep working.
4. Phones pick the change up on the next app start (at most once an hour, and a new value is used after it has been
   fetched). The last answer is kept on the phone, so it also holds offline. Re-enable by setting `true` and publishing.
   For an emergency, publish, then ask testers to reopen the app twice.

### Remote game order: put the best games on top
By default the home screen shows popular games first: the ones this player plays most, then a built-in popular list
(`POPULAR` in `app/src/launcher/order.ts`, edit it as Analytics shows what is played). You can override it from the
console and pin chosen games to the top, again with Remote Config:
1. Add parameter `games_order_enabled` (**Boolean**, default `false`) and parameter `games_order` (**String**, default empty).
2. Set `games_order` to game ids, best first, separated by commas, for example `snake,tetris,2048,letter-lock,memory`.
   Game ids are the folder names under `games/` (for example `word-drop`, `brick-breaker`). Take the order from
   **Analytics > Events > game_start** by `game_id` (step 6 below), or from your own judgement.
3. Set `games_order_enabled` to `true` and **Publish changes**.
4. Listed games come first in your order; every other game follows in the default popular order; games that are not out yet
   stay last; unknown ids are ignored. Set `games_order_enabled` back to `false` (or empty the list) for the default order again.
   Phones pick it up on the next app start (the same hourly fetch as the switches above) and keep it offline.

### 6. Analytics: find your most-played games
The app logs `game_start` (with `game_id` and `mode`) every time a run begins, and `game_over` (with `game_id`, `mode`,
`score`, `duration_s`, `personal_best`) when it ends. Other events: `game_revive` (a run continued after game over), `screen_view`, `level_up`, `spin_wheel`, `login`, `ad_reward`.
1. Console > **Analytics > Events**. After a few hours `game_start` appears (use **DebugView** for instant checks:
   `adb shell setprop debug.firebase.analytics.app com.zynapte.halo`, then open Analytics > DebugView).
2. Make `game_id` reportable: **Analytics > Custom definitions > Create custom dimension**: Dimension name `Game`, scope
   **Event**, event parameter `game_id`. Do the same for `mode` and `duration_s` (as a custom metric) if you want them.
   Custom dimensions fill in from the moment they are created (up to 24 h to appear).
3. See the ranking: **Analytics > Reports > Engagement > Events > game_start**, then add the **Game** dimension to the
   card. For deeper views use **Explore > Free form**: rows = Game, values = Event count (game_start) and Active users.
4. Optional: link BigQuery (**Project settings > Integrations > BigQuery**) to query `game_start` by `game_id` with SQL.

### 7. Crashlytics
1. Console > **Release & Monitor > Crashlytics > Enable**.
2. Build a release (`pnpm android:bundle`) and run it once; the first crash report arrives within minutes.
   Native crashes, including Rust panics, are caught (the NDK reporter is included). JavaScript errors
   (uncaught errors and unhandled promise rejections) are sent as non-fatal exceptions so web-layer bugs show up too.
3. For readable native stack traces upload the symbols: `./scripts/android-symbols.sh`, then
   `firebase crashlytics:symbols:upload --app=<android-app-id> release/nukkad-arcade-*-symbols.zip` (the app id is in
   `google-services.json`, `mobilesdk_app_id`). Upload the Play mapping file too if Crashlytics asks for it.
4. Test: temporarily throw an error in a debug build and check **Crashlytics > Issues**.

### 8. Push notifications (Cloud Messaging)
1. Nothing to configure for Android beyond `google-services.json`. Players who turn on **News and offers** in
   Settings (this asks the Android 13+ notification permission) join the topic `all`.
2. Send a test: Console > **Engage > Messaging > Create your first campaign > Firebase Notification messages**.
   Write title and text, target **Topic: all**, send. Phones show it in the notification shade (and as a banner when the
   app is open). Data-only messages with `title` and `body` fields are shown too.
3. To segment later, add more topics in `NotifyBridge.subscribeTopic` calls (for example one per language).

### 9. "A life is back" alerts (local, no server)
1. In Settings, **Tell me when a life is back** turns this on (it asks for the notification permission). The out-of-lives
   screen also offers it.
2. When the player leaves the app, the app works out when the first empty game gets a life back (one life every
   30 minutes) and schedules one notification for that moment; it is cancelled when they return.
3. The alert is approximate (Android may fire it a few minutes late to save battery) and is dropped by a phone restart
   until the app is opened again. It is never sent during the first, unlimited-lives week.

### 10. Build and publish
1. Build as usual: `pnpm android:bundle`. Settings now show the account card, the privacy and notification toggles.
2. Update the **privacy policy** and Play **Data safety**: Analytics (app activity, device identifiers, diagnostics),
   Crashlytics (crash logs, diagnostics), Authentication/Firestore (account ID, name, scores), Messaging (device token).
   In the EEA/UK collect consent (the AdMob consent form in the app covers ads; review with your legal advisor whether
   you want analytics off until consent) and keep the "share usage data" switch visible.

---

## iOS
Sign in with Apple is wired: `src-tauri/gen/apple/Sources/halo/AppleAuthBridge.swift` adds `window.HaloAuth`, and the web
Firebase SDK handles the account. Setup steps are in `scripts/publish/apple-login.example.yml`; release steps are in
[release/ios.md](../release/ios.md). It has not been tested on a real iPhone.

Native Firebase on iOS (Analytics, Crashlytics, push through APNs, the `HaloFirebase` and `HaloNotify` bridges) is not
built yet. Android is complete.

## How it fits together
- `app/src/cloud/`: sign-in, Firestore data and sync (`schema.ts` holds the unit-tested rules).
- `app/src/telemetry/`: `native.ts` (bridges), `analytics.ts` (events, error reporting), `life-alerts.ts`,
  `permissions.ts`, `start.ts`.
- Android: `FirebaseBridge.kt`, `NotifyBridge.kt`, `HaloMessagingService.kt`, `LifeAlarmReceiver.kt`, `Notifier.kt`,
  `AuthBridge.kt`; Gradle applies the Google services and Crashlytics plugins only when `google-services.json` exists.
- Firestore data (see `firebase/firestore.rules`, tested in `firebase/tests`): `users/{uid}` coin totals, `boards/{game__mode}/entries/{uid}` best
  scores, `central/{uid}` total XP. Scores go up only when better; coins sync as earned/spent totals that only grow;
  coins a guest earned join the account once, at first sign-in.

## To do before a public release
- **Account deletion.** The app deletes accounts from the account card (`app/src/cloud/delete-account.ts`). Google Play
  also asks for a web page that explains how to request deletion (Play Console > App content > Data safety).
- Host `PRIVACY.md` at a public URL and put it in the Play listing and the app's About screen.

## Limits
- Scores and coins are written by the app, so a modified app could cheat; the rules cap what one write can do but only
  a server could verify a run.
- Online boards show the nickname and avatar of the local profile active when the score was sent.
- Alarms are cleared by a phone restart; they are set again the next time the app goes to the background.

## Signing in: profile name and which progress is kept
- After a sign-in the active local profile takes the account's name (up to 20 characters; markup characters removed).
- **Progress** here means XP and level, runs, and coins. Only one side is kept:
  - A new account takes this device's progress. A new device takes the account's progress, with no question.
  - If this device and the account both have progress and they differ, the app asks once: **keep this device's
    progress** (the account's online data is deleted and replaced by this device's) or **keep my account's progress**
    (this device's XP and coins are replaced). **Cancel sign-in** signs the player out again and changes nothing.
  - After that the device is linked to the account, so later sign-ins just sync.
- Scores saved on a device stay on that device either way (they are local history). Online leaderboard entries come from
  the side that was kept.
- Needs a connection to read the account: when offline the choice waits and is asked once the phone is back online.
- Limit from the security rules: a first upload of coins can be at most 20,000 at once, so an unusually rich device that
  keeps its progress may be capped; raise the `create` limit in `firebase/firestore.rules` if that matters.

## Debugging on a phone
`pnpm android:debug` collects what you need over USB (`scripts/android-debug.sh`; output goes to the git-ignored `debug/`):
`clear` empties the log, then repeat the problem and run `errors` (the failures only), `all` (full log plus screenshot),
`shot`, `live` (follow the log) or `record` (a short screen video). `restart` relaunches the app with a clean log.
