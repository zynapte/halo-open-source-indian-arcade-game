#!/usr/bin/env bash
# Build a signed App Store IPA and upload it to TestFlight. It does NOT submit for review or release.
#
#   pnpm ios:testflight                  build, sign and upload (build number 1; raise it with --build for each upload)
#   pnpm ios:testflight -- --build 3     CFBundleVersion suffix (must be higher than the last upload)
#   pnpm ios:testflight -- --no-upload   stop after the signed IPA (scratch dir printed)
#
# Needs in scripts/publish/.env: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH, APPLE_TEAM_ID, and the
# "Apple Distribution" certificate in the login keychain. The App Store profile is created through the API if missing.
set -euo pipefail

BUILD=1
UPLOAD=1
BUNDLE_ID="com.zynapte.halo"
PROFILE="Halo AppStore"

while [ $# -gt 0 ]; do
  case "$1" in
    --build) BUILD="${2:?missing build number}"; shift ;;
    --no-upload) UPLOAD=0 ;;
    --) ;;
    -h|--help) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $1"; exit 1 ;;
  esac
  shift
done

step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=lib/publish-env.sh
source scripts/lib/publish-env.sh
load_publish_env scripts/publish/.env
use_firebase_config

OUT="$(mktemp -d)"
step "App Store profile"
PROFILE_COPY="scripts/publish/apple/profiles/AppStore_${BUNDLE_ID}.mobileprovision" \
  node scripts/lib/asc-profile.mjs "$BUNDLE_ID" "$PROFILE"

step "Build and archive"
export APPLE_DEVELOPMENT_TEAM="$APPLE_TEAM_ID" APPLE_API_KEY="$ASC_KEY_ID" APPLE_API_ISSUER="$ASC_ISSUER_ID" APPLE_API_KEY_PATH="$ASC_KEY_PATH"
# Keep the machine's home and project paths out of the binary.
export RUSTFLAGS="${RUSTFLAGS:-} --remap-path-prefix=${CARGO_HOME:-$HOME/.cargo}=/cargo --remap-path-prefix=$HOME/.rustup=/rustup --remap-path-prefix=$PWD=/src"
pnpm icons
# A failed build must not fall through to the archive left by an earlier one.
rm -rf src-tauri/gen/apple/build/halo_iOS.xcarchive
# tauri archives, then fails to export with an API key that cannot use cloud signing; the archive is all we need.
FEATURES=()
[ "${HALO_ADMOB:-false}" = true ] && FEATURES=(--features admob)
echo "AdMob: ${HALO_ADMOB:-false}"
pnpm tauri ios build --export-method app-store-connect --build-number "$BUILD" --ci ${FEATURES[@]+"${FEATURES[@]}"} || true
ARCHIVE="src-tauri/gen/apple/build/halo_iOS.xcarchive"
[ -d "$ARCHIVE" ] || { echo "No archive at $ARCHIVE: the build failed above." >&2; exit 1; }

step "Export signed IPA"
cat > "$OUT/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>teamID</key><string>${APPLE_TEAM_ID}</string>
<key>signingStyle</key><string>manual</string>
<key>signingCertificate</key><string>Apple Distribution</string>
<key>provisioningProfiles</key><dict><key>${BUNDLE_ID}</key><string>${PROFILE}</string></dict>
<key>uploadSymbols</key><true/>
</dict></plist>
PLIST
xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportOptionsPlist "$OUT/ExportOptions.plist" -exportPath "$OUT/export" | tail -2
IPA="$OUT/export/Nukkad Arcade.ipa"
[ -f "$IPA" ] || { echo "Export produced no IPA." >&2; exit 1; }
echo "IPA: $IPA"

if [ "$UPLOAD" -eq 1 ]; then
  step "Upload to TestFlight"
  # altool looks for the key under ./private_keys/AuthKey_<id>.p8 in its working directory.
  mkdir -p "$OUT/up/private_keys"
  ln -s "$ASC_KEY_PATH" "$OUT/up/private_keys/AuthKey_${ASC_KEY_ID}.p8"
  (cd "$OUT/up" && xcrun altool --upload-app -f "$IPA" -t ios --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID" 2>&1 | grep -E "UPLOAD|Delivery UUID|ERROR: .*(rror|ailed)" )
  rm -rf "$OUT/up"
  printf '\n\033[32mUploaded.\033[0m Processing takes a few minutes; then pick the build in App Store Connect > TestFlight.\n'
fi
