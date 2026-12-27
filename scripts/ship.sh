#!/usr/bin/env bash
# One command to check, commit, build the release APK and install it on a connected Android device.
#
#   pnpm ship -- -m "feat: my change"     check + commit + build + install
#   pnpm ship                             same, with an automatic commit message
#   pnpm ship -- --no-commit              check + build + install (leave git alone)
#   pnpm ship -- --skip-check             skip lint/tests/licences (faster, riskier)
#   pnpm ship -- --dry-run                print what would run
#   pnpm ship -- -s SERIAL                pick a device (other flags go to android-release.sh)
#
# Order: pnpm check -> git add -A + commit -> scripts/android-release.sh. Nothing is committed if the checks fail.
set -euo pipefail

MESSAGE=""
COMMIT=1
CHECK=1
DRY=0
PASSTHROUGH=()

usage() {
  sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'
  echo
  echo "Options: -m|--message TEXT  --no-commit  --skip-check  --dry-run  -h|--help"
  echo "Anything else (e.g. --no-launch, -s SERIAL) is passed to scripts/android-release.sh."
}

while [ $# -gt 0 ]; do
  case "$1" in
    -m|--message) MESSAGE="${2:?missing commit message}"; shift ;;
    --no-commit) COMMIT=0 ;;
    --skip-check) CHECK=0 ;;
    --dry-run) DRY=1 ;;
    -h|--help) usage; exit 0 ;;
    *) PASSTHROUGH+=("$1") ;;
  esac
  shift
done

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
run() { if [ "$DRY" -eq 1 ]; then echo "[dry-run] $*"; else "$@"; fi; }

if [ "$CHECK" -eq 1 ]; then
  step "Checks (lint, types, tests, boundaries, licences)"
  run pnpm check
fi

if [ "$COMMIT" -eq 1 ]; then
  step "Commit"
  if [ -z "$(git status --porcelain)" ]; then
    echo "Nothing to commit."
  else
    git status --short
    [ -n "$MESSAGE" ] || MESSAGE="chore: update ($(date '+%Y-%m-%d %H:%M'))"
    run git add -A
    run git commit -q -m "$MESSAGE"
    [ "$DRY" -eq 1 ] || git log --oneline -1
  fi
fi

step "Build and install"
run ./scripts/android-release.sh ${PASSTHROUGH[@]+"${PASSTHROUGH[@]}"}
