#!/usr/bin/env bash
# Build a standalone release IPA for iOS.
#
#   ./scripts/ios-release.sh
#   ./scripts/ios-release.sh --target aarch64
#   ./scripts/ios-release.sh --open
set -euo pipefail

TARGET="aarch64"
OPEN_XCODE=0

usage() {
  echo "Usage: ./scripts/ios-release.sh [--target aarch64|aarch64-sim] [--open] [-h|--help]"
}

while [ $# -gt 0 ]; do
  case "$1" in
    --target) TARGET="${2:?missing target}"; shift ;;
    --open) OPEN_XCODE=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1"; usage; exit 1 ;;
  esac
  shift
done

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

printf '\n\033[1m==> Building iOS Release (%s)...\033[0m\n' "$TARGET"
pnpm icons
if [ "$OPEN_XCODE" -eq 1 ]; then
  pnpm tauri ios build --target "$TARGET" --no-sign --open
else
  pnpm tauri ios build --target "$TARGET" --no-sign
fi

IPA_PATH="src-tauri/gen/apple/build/arm64/Nukkad Arcade.ipa"
if [ -f "$IPA_PATH" ]; then
  printf '\n\033[32mSuccess! iOS Release bundle created at:\033[0m\n%s (%s)\n' "$IPA_PATH" "$(ls -lh "$IPA_PATH" | awk '{print $5}')"
fi
