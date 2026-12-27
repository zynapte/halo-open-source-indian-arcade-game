# Android release

iOS: see [ios.md](ios.md). Only maintainers with store access need this page.

## Build and upload
1. Create an upload keystore once (keep it safe, never commit):
   `keytool -genkeypair -keystore scripts/publish/android/halo-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`
2. Put credentials in `scripts/publish/android/halo-keystore.properties` (git-ignored; `storeFile` is relative to that folder):
   `storeFile=halo-upload.jks`, `storePassword=…`, `keyAlias=upload`, `keyPassword=…`.
   CI uses env vars `HALO_KEYSTORE_FILE`, `HALO_KEYSTORE_PASSWORD`, `HALO_KEY_ALIAS`, `HALO_KEY_PASSWORD`.
   Without either, gradle falls back to the local sideload key, which Play rejects.
3. Bump `version` in `src-tauri/tauri.conf.json` and `bundle.android.versionCode` (must increase on every upload).
4. Build: `pnpm android:aab` → `src-tauri/gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab`.
5. Enrol in Play App Signing and upload the AAB to internal testing. Listing assets and copy: `docs/store/listing/`.
   CI (`android.yml`) fails if the arm64 APK exceeds 25 MB (`tools/check-size.mjs`).

Shortcuts: `pnpm android:bundle` builds, checks and copies the bundle to `release/`; `pnpm play:release` also uploads it.

## Store checklist
- Icon (done), screenshots (6.7", 6.5", 5.5" iPhone; phone + 7"/10" Android)
- Privacy policy URL (publish [PRIVACY.md](../store/listing/PRIVACY.md)), age rating questionnaire
- Name check: "Nukkad Arcade" trademark search before first submission; bundle id `com.zynapte.halo` is permanent
