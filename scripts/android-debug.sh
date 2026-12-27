#!/usr/bin/env bash
# Grab logs and screenshots from the Android phone connected over USB.
#
#   pnpm android:debug logs              app log since launch, noise removed (saved to debug/logs-<time>.txt)
#   pnpm android:debug errors            only errors, crashes and web-page console errors
#   pnpm android:debug live              follow the app log live (Ctrl-C to stop)
#   pnpm android:debug shot              screenshot (debug/shot-<time>.png)
#   pnpm android:debug all               clear nothing; save logs + screenshot together
#   pnpm android:debug clear             empty the phone's log buffer (do this, repeat the problem, then run logs)
#   pnpm android:debug restart           force-stop and relaunch the app with a clean log
#   pnpm android:debug record [seconds]  screen recording, default 15 s (debug/rec-<time>.mp4)
#
# Options: -s|--serial ID  pick a device when several are connected. Output folder debug/ is git-ignored.
set -euo pipefail

PKG="com.zynapte.halo"
SERIAL=""
CMD=""
ARG=""

usage() { sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; }
fail() { printf '\033[31mError: %s\033[0m\n' "$1" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --) ;;
    -s|--serial) SERIAL="${2:?missing serial}"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) if [ -z "$CMD" ]; then CMD="$1"; else ARG="$1"; fi ;;
  esac
  shift
done
[ -n "$CMD" ] || { usage; exit 1; }

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
command -v adb >/dev/null || fail "adb not found. Install the Android SDK platform-tools."

adbd() { if [ -n "$SERIAL" ]; then adb -s "$SERIAL" "$@"; else adb "$@"; fi; }
[ "$(adb devices | grep -cw device)" -ge 1 ] || fail "No phone connected. Plug it in and allow USB debugging."

STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="debug"
mkdir -p "$OUT"

# Hide the very chatty parts that bury the useful lines.
NOISE='jni::|mdns_sd|nativeloader|vulkan|HWUI|Choreographer|ImeTracker|AudioStream|IsochronousClock|VRI\[|AutofillManager|InteractionJank|avc: |SessionLifecycle|ProfileInstaller|FilePhenotypeFlags'

app_log() {
  local pid
  pid="$(adbd shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')"
  [ -n "$pid" ] || fail "$PKG is not running. Open the app (or run: pnpm android:debug restart)."
  adbd logcat -d --pid="$pid" | grep -vE "$NOISE"
}

wake() { adbd shell input keyevent KEYCODE_WAKEUP >/dev/null 2>&1 || true; }

take_shot() {
  wake
  local file="$OUT/shot-$STAMP.png"
  adbd exec-out screencap -p >"$file"
  echo "Screenshot: $file"
}

save_logs() {
  local file="$OUT/logs-$STAMP.txt"
  app_log >"$file"
  echo "Log: $file ($(wc -l <"$file" | tr -d ' ') lines)"
  echo "--- errors ---"
  grep -E " E |FATAL|AndroidRuntime|webview::|CONSOLE.*(ERROR|error)|Exception|Caused by" "$file" | tail -15 || true
}

case "$CMD" in
  logs) save_logs ;;
  errors)
    app_log | grep -E " E |FATAL|AndroidRuntime|webview::|CONSOLE.*(ERROR|error)|Exception|Caused by|sign-in failed" | tail -60
    ;;
  live)
    pid="$(adbd shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')"
    [ -n "$pid" ] || fail "$PKG is not running."
    adbd logcat --pid="$pid" | grep --line-buffered -vE "$NOISE"
    ;;
  shot) take_shot ;;
  all) take_shot; save_logs ;;
  clear) adbd logcat -c; echo "Log buffer cleared. Repeat the problem, then run: pnpm android:debug all" ;;
  restart)
    adbd logcat -c
    adbd shell am force-stop "$PKG"
    wake
    adbd shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
    echo "Relaunched $PKG with a clean log. Wait a few seconds, then: pnpm android:debug all"
    ;;
  record)
    secs="${ARG:-15}"
    wake
    adbd shell screenrecord --time-limit "$secs" "/sdcard/halo-rec.mp4" || true
    adbd pull -q /sdcard/halo-rec.mp4 "$OUT/rec-$STAMP.mp4"
    adbd shell rm /sdcard/halo-rec.mp4
    echo "Recording: $OUT/rec-$STAMP.mp4"
    ;;
  *) echo "Unknown command: $CMD"; usage; exit 1 ;;
esac
