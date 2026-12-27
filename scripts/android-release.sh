#!/usr/bin/env bash
# Build a standalone release APK and install it on a connected Android device.
#
#   pnpm android:install            build + install + launch
#   pnpm android:install -- --no-build     install the last built APK
#   pnpm android:install -- --build-only   build only
#   pnpm android:install -- -s SERIAL      pick a device when several are connected
#
# A release build bundles the frontend, so it needs no dev server (unlike `tauri android dev`).
set -euo pipefail

APP_ID="com.zynapte.halo"
BUILD=1
INSTALL=1
LAUNCH=1
SERIAL=""

usage() {
  sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
  echo
  echo "Options: --no-build  --build-only  --no-launch  -s|--serial SERIAL  -h|--help"
}

while [ $# -gt 0 ]; do
  case "$1" in
    --no-build) BUILD=0 ;;
    --build-only) INSTALL=0; LAUNCH=0 ;;
    --no-launch) LAUNCH=0 ;;
    -s|--serial) SERIAL="${2:?missing serial}"; shift ;;
    --) ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1"; usage; exit 1 ;;
  esac
  shift
done

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Store/publish settings (scripts/publish/.env): HALO_ADMOB, signing, ... Real env vars win over the file.
# shellcheck source=lib/publish-env.sh
source scripts/lib/publish-env.sh
load_publish_env scripts/publish/.env
use_firebase_config

step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
fail() { printf '\033[31mError: %s\033[0m\n' "$1" >&2; exit 1; }

# --- environment ---------------------------------------------------------------------------
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
if [ -d "$ANDROID_HOME/ndk" ]; then
  export NDK_HOME="${NDK_HOME:-$ANDROID_HOME/ndk/$(ls -1 "$ANDROID_HOME/ndk" | sort -V | tail -n 1)}"
fi
if [ -z "${JAVA_HOME:-}" ]; then
  if [ -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]; then
    export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
  elif [ -x /usr/libexec/java_home ]; then
    JAVA_HOME="$(/usr/libexec/java_home -v 17 2>/dev/null || /usr/libexec/java_home)"; export JAVA_HOME
  fi
fi
export PATH="$PATH:$ANDROID_HOME/platform-tools:${JAVA_HOME:+$JAVA_HOME/bin}"
command -v adb >/dev/null || fail "adb not found. Install Android platform-tools."

ADB=(adb)
[ -n "$SERIAL" ] && ADB=(adb -s "$SERIAL")

# --- device --------------------------------------------------------------------------------
pick_device() {
  local devices count
  devices="$(adb devices | awk 'NR>1 && $2=="device" {print $1}')"
  count="$(printf '%s\n' "$devices" | grep -c . || true)"
  [ "$count" -ge 1 ] || fail "No Android device connected (enable USB debugging and accept the prompt)."
  if [ -z "$SERIAL" ] && [ "$count" -gt 1 ]; then
    printf 'Several devices connected:\n%s\n' "$devices"
    fail "Pass one with: --serial <id>"
  fi
  [ -n "$SERIAL" ] || { SERIAL="$devices"; ADB=(adb -s "$SERIAL"); }
}

if [ "$BUILD" -eq 1 ] || [ "$INSTALL" -eq 1 ]; then
  step "Device"
  pick_device
  ABI="$("${ADB[@]}" shell getprop ro.product.cpu.abi | tr -d '\r\n')"
  echo "Using $SERIAL ($ABI)"
fi

# --- build ---------------------------------------------------------------------------------
case "${ABI:-arm64-v8a}" in
  arm64-v8a) TARGET=aarch64; RUST_TARGET=aarch64-linux-android ;;
  armeabi-v7a) TARGET=armv7; RUST_TARGET=armv7-linux-androideabi ;;
  x86_64) TARGET=x86_64; RUST_TARGET=x86_64-linux-android ;;
  x86) TARGET=i686; RUST_TARGET=i686-linux-android ;;
  *) TARGET=aarch64; RUST_TARGET=aarch64-linux-android ;;
esac

APK_DIR="src-tauri/gen/android/app/build/outputs/apk"
find_apk() {
  find "$APK_DIR" -name '*release*.apk' -type f -print0 2>/dev/null | xargs -0 ls -t 2>/dev/null | head -n 1
}

if [ "$BUILD" -eq 1 ]; then
  step "Build release APK ($TARGET)"
  rustup target list --installed | grep -q "$RUST_TARGET" || rustup target add "$RUST_TARGET"
  [ -d src-tauri/gen/android ] || pnpm tauri android init
  KEYSTORE="src-tauri/gen/android/app/release.keystore"
  if [ ! -f "$KEYSTORE" ]; then
    echo "Creating a local signing key (kept out of git)..."
    keytool -genkey -v -keystore "$KEYSTORE" -alias halo -keyalg RSA -keysize 2048 -validity 10000 \
      -storepass halopassword -keypass halopassword \
      -dname "CN=Nukkad Arcade, OU=Gaming, O=Zynapte, L=San Francisco, S=CA, C=US" >/dev/null 2>&1
  fi
  pnpm install --frozen-lockfile --offline >/dev/null 2>&1 || pnpm install --frozen-lockfile
  echo "AdMob: ${HALO_ADMOB:-false} (set HALO_ADMOB=true in scripts/publish/.env to build with ads)"
  pnpm icons
  pnpm tauri android build --apk --target "$TARGET"
fi

APK="$(find_apk)"
[ -n "$APK" ] && [ -f "$APK" ] || fail "No release APK found. Run without --no-build."
step "APK"
echo "$APK ($(du -h "$APK" | cut -f1), built $(date -r "$APK" '+%H:%M:%S'))"

[ "$INSTALL" -eq 1 ] || exit 0

# --- install -------------------------------------------------------------------------------
step "Install"
if ! OUTPUT="$("${ADB[@]}" install -r "$APK" 2>&1)"; then
  if grep -q "INSTALL_FAILED_UPDATE_INCOMPATIBLE\|signatures do not match" <<<"$OUTPUT"; then
    echo "Installed copy is signed differently (e.g. an old debug build)."
    echo "Uninstalling it first; its local data (profiles, scores) will be lost."
    "${ADB[@]}" uninstall "$APP_ID" >/dev/null
    "${ADB[@]}" install -r "$APK"
  else
    echo "$OUTPUT"; fail "adb install failed."
  fi
else
  echo "$OUTPUT"
fi

if [ "$LAUNCH" -eq 1 ]; then
  step "Launch"
  "${ADB[@]}" shell input keyevent KEYCODE_WAKEUP >/dev/null 2>&1 || true
  "${ADB[@]}" shell am force-stop "$APP_ID" >/dev/null 2>&1 || true
  "${ADB[@]}" shell am start -S -n "$APP_ID/.MainActivity" >/dev/null
  echo "Nukkad Arcade is running on $SERIAL."
fi
