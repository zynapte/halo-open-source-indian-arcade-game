#!/usr/bin/env bash
# Build the signed release bundle (AAB) and upload it to Google Play with fastlane supply.
#
#   pnpm play:release                         build + upload to the internal track as a draft (safe default)
#   pnpm play:release -- --track production   another track: internal | alpha | beta | production
#   pnpm play:release -- --status completed --yes   roll out to everyone straight away (needs --yes)
#   pnpm play:release -- --bump               raise the versionCode first (Play needs a new one per upload)
#   pnpm play:release -- --no-build           upload the last built bundle
#   pnpm play:release -- --check              only test the Play credentials and app access
#   pnpm play:release -- --dry-run            print what would run
#
# Settings come from scripts/publish/.env (PLAY_JSON_KEY_PATH, HALO_ADMOB, ...);
# real environment variables win. Release notes (max 500 characters): docs/store/listing/release-notes.txt.
set -euo pipefail

PACKAGE="com.zynapte.halo"
TRACK="internal"
STATUS=""
BUILD=1
BUMP=0
CHECK=0
DRY=0
YES=0

usage() { sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; }
step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
fail() { printf '\033[31mError: %s\033[0m\n' "$1" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --track) TRACK="${2:?missing track}"; shift ;;
    --status) STATUS="${2:?missing status}"; shift ;;
    --bump) BUMP=1 ;;
    --no-build) BUILD=0 ;;
    --check) CHECK=1 ;;
    --dry-run) DRY=1 ;;
    --yes) YES=1 ;;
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

case "$TRACK" in internal|alpha|beta|production) ;; *) fail "Unknown track '$TRACK'." ;; esac
# Drafts are the default. Going live without a human review step needs an explicit --yes.
STATUS="${STATUS:-draft}"
case "$STATUS" in draft|completed|halted|inProgress) ;; *) fail "Unknown status '$STATUS'." ;; esac
if [ "$STATUS" != "draft" ] && [ "$YES" -ne 1 ]; then
  fail "Status '$STATUS' publishes to users. Re-run with --yes to confirm (or use --status draft)."
fi

KEY="${PLAY_JSON_KEY_PATH:-}"
[ -n "$KEY" ] && [ -f "$KEY" ] || fail "PLAY_JSON_KEY_PATH is not set or the file is missing (scripts/publish/.env)."
command -v fastlane >/dev/null || fail "fastlane is not installed (brew install fastlane)."
SERVICE_ACCOUNT="$(python3 -c "import json,sys;print(json.load(open(sys.argv[1])).get('client_email',''))" "$KEY")"

# --- credentials and app access ------------------------------------------------------------
step "Play access ($PACKAGE, track $TRACK)"
CHECK_LOG="$(mktemp)"
if ! fastlane run google_play_track_version_codes package_name:"$PACKAGE" track:"$TRACK" json_key:"$KEY" >"$CHECK_LOG" 2>&1; then
  if grep -q "does not have permission" "$CHECK_LOG"; then
    fail "The service account has no access to this app. In Play Console > Users and permissions, invite
  $SERVICE_ACCOUNT
with release permissions for $PACKAGE, then run again."
  elif grep -q "Package not found" "$CHECK_LOG"; then
    fail "Package $PACKAGE does not exist in this Play account. Create the app in Play Console first."
  fi
  sed 's/\x1b\[[0-9;]*m//g' "$CHECK_LOG" | grep -E "Google Api Error|Error" | head -3
  fail "Could not reach Google Play with this key."
fi
echo "OK as $SERVICE_ACCOUNT"
[ "$CHECK" -eq 1 ] && exit 0

# --- build ---------------------------------------------------------------------------------
if [ "$BUILD" -eq 1 ]; then
  step "Build release bundle"
  if [ "$DRY" -eq 1 ]; then echo "[dry-run] ./scripts/android-bundle.sh${BUMP:+ (bump=$BUMP)}"; elif [ "$BUMP" -eq 1 ]; then ./scripts/android-bundle.sh --bump; else ./scripts/android-bundle.sh; fi
fi
AAB="$(ls -t release/nukkad-arcade-*.aab 2>/dev/null | grep -v symbols | head -n 1 || true)"
if [ "$DRY" -ne 1 ] && { [ -z "$AAB" ] || [ ! -f "$AAB" ]; }; then fail "No bundle in release/. Run without --no-build."; fi
[ "$DRY" -eq 1 ] || ./scripts/android-symbols.sh | sed 's/^/Native debug symbols: /'

# --- upload --------------------------------------------------------------------------------
NOTES="docs/store/listing/release-notes.txt"
[ ! -s "$NOTES" ] || [ "$(wc -c <"$NOTES")" -le 500 ] || fail "$NOTES is over Play's 500 character limit."
ARGS=(package_name:"$PACKAGE" json_key:"$KEY" aab:"$AAB" track:"$TRACK" release_status:"$STATUS"
  skip_upload_metadata:true skip_upload_images:true skip_upload_screenshots:true
  skip_upload_apk:true)
if [ -s "$NOTES" ]; then
  echo "Release notes: $NOTES"
  META_DIR="$(mktemp -d)/metadata/android"
  mkdir -p "$META_DIR/en-US/changelogs"
  VC="$(grep -E '^tauri.android.versionCode=' src-tauri/gen/android/app/tauri.properties | cut -d= -f2)"
  cp "$NOTES" "$META_DIR/en-US/changelogs/${VC:-1}.txt"
  ARGS+=(metadata_path:"$META_DIR")
fi

step "Upload to Google Play ($TRACK, $STATUS)"
if [ "$DRY" -eq 1 ]; then
  echo "[dry-run] fastlane run supply ${ARGS[*]}"
  exit 0
fi
fastlane run supply "${ARGS[@]}"
printf '\n\033[32mDone.\033[0m %s is on the %s track as %s.\n' "$PACKAGE" "$TRACK" "$STATUS"
