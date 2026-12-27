# scripts/publish/

Local store-publishing settings and credentials, for maintainers. Everything here is git-ignored except this file and
the example files. Contributors do not need any of it.

| Path | What |
| --- | --- |
| `.env` | publishing settings; copy `.env.example` |
| `android/halo-upload.jks`, `android/halo-keystore.properties` | Play upload key, see [Android release](../../docs/release/android.md) |
| `firebase/google-services-halo.json` | Firebase Android config, see [Firebase](../../docs/services/firebase.md) |
| `apple-login.yml` | Sign in with Apple settings; copy `apple-login.example.yml` |
| `apple/`, `google/` | App Store Connect key and profiles, Play service account |

Never commit anything from these paths, and never put another project's keys here.
