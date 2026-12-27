# iOS release: step by step

Bundle id `com.zynapte.halo`, team ID from `APPLE_TEAM_ID` in your local `scripts/publish/.env`. Steps marked **You** need your Apple or Firebase login; **Code** steps are done
in this repo. Nothing here has run on a real iPhone yet, including Sign in with Apple.

Build commands:

| Command | Result |
| --- | --- |
| `pnpm ios:release` | unsigned IPA (`scripts/ios-release.sh`) |
| `pnpm ios:testflight` | signed IPA uploaded to TestFlight (`scripts/ios-testflight.sh`); it does not submit for review |

## 1. Accept the Apple agreement (You)
Apple's API returns 403 "agreement not signed or expired" until the Account Holder accepts it.
Open developer.apple.com/account and appstoreconnect.apple.com and accept every banner.
Check: App Store Connect API calls stop returning 403.

## 2. App ID and capability (You)
developer.apple.com > Certificates, Identifiers & Profiles > Identifiers > `com.zynapte.halo` (create it if missing) > tick
**Sign in with Apple** > Edit > **Enable as a primary App ID** > Save. Leave the *Server-to-Server Notification Endpoint*
empty (optional; Nukkad Arcade has no server to receive it).
App Review also expects in-app account deletion (guideline 5.1.1(v)) with the Apple token revoked; test it on a device before submitting.

## 3. App record (You)
App Store Connect > Apps > + > New App: platform iOS, name, primary language, bundle id `com.zynapte.halo`, SKU.

## 4. Firebase (You)
1. Console > project `halo-8486a` > Authentication > Sign-in method > **Apple** > Enable > Save (iOS needs no Services ID or key).
2. Project settings > Your apps > add the iOS app with bundle id `com.zynapte.halo`.
3. Optional: `GoogleService-Info.plist` (Project settings > Your apps > the iOS app > download) into `src-tauri/gen/apple/halo_iOS/`. The
   app uses the web Firebase SDK in its webview, so nothing reads it today; the signed build works without it.
4. Android and web only: the Services ID, key and secret are in `scripts/publish/apple-login.yml` (see `pnpm apple:login check`).

## 5. Signing (You)
- Install your team's **Apple Distribution** certificate in the login keychain.
- You need an **App Store** provisioning profile for `com.zynapte.halo` with Sign in with Apple. `pnpm ios:testflight`
  creates it through the App Store Connect API if it is missing.

## 6. Store listing (You)
App Store Connect > the app: screenshots (6.9-inch and 6.5-inch iPhone), description, keywords, support URL, **privacy policy URL**,
age rating, App Privacy answers (AdMob, Firebase Analytics and Crashlytics collect data; Apple login uses name and email),
export compliance, and review notes with a demo path. Sign in with Apple is required because the app offers Google sign-in.

## 7. Signed build and TestFlight upload
1. Set `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_PATH` and `APPLE_TEAM_ID` in `scripts/publish/.env`.
2. Run `pnpm check` and `pnpm icons`.
3. Run `pnpm ios:testflight -- --build <n>`. `<n>` must be higher than the last upload.

## 8. Test on a device (You)
Install from TestFlight on an iPhone signed into an Apple ID. Check: launch, sign in with Apple, a run in three games, lives mode
picker, Settings, leaderboard, ad flow. Fix anything before review.

## 9. Submit and roll out (You, or Code after you say so)
1. App Store Connect > the version > pick the TestFlight build > **Add for Review** > Submit.
2. Release option: **Manually release** or **Automatically after approval**.
3. After release, set **Phased release for automatic updates** (7 days, 1% to 100%) or release to everyone at once.
   Phased release only applies to updates, not to the first release.
4. Release notes: reuse `docs/store/listing/release-notes.txt` (drop Android-only lines).

## 10. Afterwards
Watch Crashlytics and App Store Connect crash reports for a day. Hardcore leaderboards need Game Center board ids before they go online
([run rules](../architecture/run-rules.md), open items).

## Checklist
- [ ] Agreement accepted
- [ ] App ID has Sign in with Apple
- [ ] App record created
- [ ] Firebase: Apple provider on, iOS app added, `GoogleService-Info.plist` in place
- [ ] App Store profile for `com.zynapte.halo`
- [ ] Listing, privacy policy, age rating, App Privacy done
- [ ] Signed build uploaded to TestFlight
- [ ] Tested on a real iPhone
- [ ] Submitted, approved, released
