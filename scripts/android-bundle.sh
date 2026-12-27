#!/usr/bin/env bash
# Build the signed release bundle (.aab) for Google Play, check it, and copy it to release/.
#
#   pnpm android:bundle                 build with the settings in scripts/publish/.env
#   pnpm android:bundle -- --bump       raise the versionCode by one first (Play needs a new one per upload) and commit src-tauri/tauri.conf.json
#   pnpm android:bundle -- --no-ads     build without AdMob (internal builds only)
#   pnpm android:bundle -- --no-symbols skip the native debug symbols (zip and the copy inside the bundle)
#
# Output (git-ignored): release/nukkad-arcade-<version>-<versionCode>.aab and ...-symbols.zip
# Signing uses scripts/publish/android/halo-keystore.properties (or the HALO_KEYSTORE_* variables).
set -euo pipefail

BUMP=0
SYMBOLS=1

usage() { sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; }
step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
fail() { printf '\033[31mError: %s\033[0m\n' "$1" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --bump) BUMP=1 ;;
    --no-ads) export HALO_ADMOB=false ;;
    --no-symbols) SYMBOLS=0 ;;
    --) ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1"; usage; exit 1 ;;
  esac
  shift
done

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=lib/publish-env.sh
source scripts/lib/publish-env.sh
load_publish_env scripts/publish/.env
use_firebase_config

CONF="src-tauri/tauri.conf.json"
read_conf() { python3 -c "import json,sys;c=json.load(open('$CONF'));print(c['version'] if sys.argv[1]=='v' else c['bundle']['android']['versionCode'])" "$1"; }

# --- version -------------------------------------------------------------------------------
if [ "$BUMP" -eq 1 ]; then
  NEXT=$(( $(read_conf c) + 1 ))
  python3 - "$CONF" "$NEXT" <<'PY'
import json, re, sys
path, code = sys.argv[1], sys.argv[2]
text = open(path).read()
open(path, "w").write(re.sub(r'("versionCode":\s*)\d+', r'\g<1>' + code, text, count=1))
PY
  echo "versionCode -> $NEXT"
  # Commit the bump on its own so the build is reproducible and the next bump starts clean.
  if git diff --quiet -- "$CONF"; then :; else
    git commit -q -m "build(android): versionCode $NEXT" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" -- "$CONF" \
      && echo "Committed $CONF (versionCode $NEXT)" || echo "Could not commit $CONF; commit it yourself."
  fi
fi
VERSION="$(read_conf v)"
CODE="$(read_conf c)"

# --- environment ---------------------------------------------------------------------------
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
# Keep the machine's home and project paths (and so the user name) out of the native library's panic and debug strings.
export RUSTFLAGS="${RUSTFLAGS:-} --remap-path-prefix=${CARGO_HOME:-$HOME/.cargo}=/cargo --remap-path-prefix=$HOME/.rustup=/rustup --remap-path-prefix=$PWD=/src"
if [ -d "$ANDROID_HOME/ndk" ]; then
  export NDK_HOME="${NDK_HOME:-$ANDROID_HOME/ndk/$(ls -1 "$ANDROID_HOME/ndk" | sort -V | tail -n 1)}"
fi
if [ -z "${JAVA_HOME:-}" ] && [ -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]; then
  export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
fi
[ -d "$ANDROID_HOME" ] || fail "ANDROID_HOME ($ANDROID_HOME) not found. Install the Android SDK."
[ -f scripts/publish/android/halo-keystore.properties ] || [ -f src-tauri/gen/android/keystore.properties ] \
  || [ -n "${HALO_KEYSTORE_FILE:-}" ] \
  || fail "No signing key: add scripts/publish/android/halo-keystore.properties or set HALO_KEYSTORE_FILE."

# --- build ---------------------------------------------------------------------------------
step "Build Nukkad Arcade $VERSION ($CODE), AdMob: ${HALO_ADMOB:-false}"
pnpm install --frozen-lockfile --offline >/dev/null 2>&1 || pnpm install --frozen-lockfile
pnpm icons
pnpm tauri android build --aab

AAB="$(find src-tauri/gen/android/app/build/outputs/bundle -name '*release*.aab' -type f -print0 \
  | xargs -0 ls -t | head -n 1)"
[ -n "$AAB" ] && [ -f "$AAB" ] || fail "The build finished but no release .aab was found."

# --- check ---------------------------------------------------------------------------------
step "Check"
JARSIGNER="${JAVA_HOME:+$JAVA_HOME/bin/}jarsigner"
KEYTOOL="${JAVA_HOME:+$JAVA_HOME/bin/}keytool"
"$JARSIGNER" -verify "$AAB" >/dev/null 2>&1 || fail "The bundle is not signed with a valid key."
"$KEYTOOL" -printcert -jarfile "$AAB" 2>/dev/null | grep -E "Owner|SHA256" | sed 's/^ */  /'
BUILT_CODE="$(grep -E '^tauri.android.versionCode=' src-tauri/gen/android/app/tauri.properties | cut -d= -f2)"
[ "$BUILT_CODE" = "$CODE" ] || fail "Built versionCode $BUILT_CODE does not match tauri.conf.json ($CODE)."

# --- output --------------------------------------------------------------------------------
mkdir -p release
OUT="release/nukkad-arcade-$VERSION-$CODE.aab"
cp "$AAB" "$OUT"
echo "Bundle:  $OUT ($(du -h "$OUT" | cut -f1))"
if [ "$SYMBOLS" -eq 1 ]; then
  ZIP="$(./scripts/android-symbols.sh | sed 's/ (.*//')"
  cp "$ZIP" "release/nukkad-arcade-$VERSION-$CODE-symbols.zip"
  echo "Symbols: release/nukkad-arcade-$VERSION-$CODE-symbols.zip"

  # Gradle leaves the native symbols out of this build, so put them inside the bundle (where Play reads them) and sign again.
  step "Embed native debug symbols"
  python3 scripts/android-embed-symbols.py "$OUT" "$ZIP"
  props=scripts/publish/android/halo-keystore.properties
  [ -f "$props" ] || props=src-tauri/gen/android/keystore.properties
  prop() { [ -f "$props" ] && grep -E "^$1=" "$props" | head -n 1 | cut -d= -f2- || true; }
  STORE="${HALO_KEYSTORE_FILE:-$(prop storeFile)}"
  case "$STORE" in /*) ;; *) STORE="$(dirname "$props")/$STORE" ;; esac
  export HALO_SIGN_STORE_PASS="${HALO_KEYSTORE_PASSWORD:-$(prop storePassword)}"
  export HALO_SIGN_KEY_PASS="${HALO_KEY_PASSWORD:-$(prop keyPassword)}"
  "$JARSIGNER" -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$STORE" \
    -storepass:env HALO_SIGN_STORE_PASS -keypass:env HALO_SIGN_KEY_PASS "$OUT" "${HALO_KEY_ALIAS:-$(prop keyAlias)}" >/dev/null
  "$JARSIGNER" -verify "$OUT" >/dev/null 2>&1 || fail "The bundle is not signed with a valid key after embedding symbols."
  LISTING="$(unzip -l "$OUT")"
  case "$LISTING" in *com.android.tools.build.debugsymbols/*libhalo_lib.so.dbg*) ;; *) fail "The native debug symbols are not inside the bundle." ;; esac
  echo "Symbols are inside the bundle ($(du -h "$OUT" | cut -f1))."
fi
printf '\n\033[32mDone.\033[0m Upload %s in Play Console (Release > Create new release).\n' "$OUT"
