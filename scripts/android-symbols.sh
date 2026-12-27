#!/usr/bin/env bash
# Zip the unstripped native libraries per ABI so they can be uploaded to Google Play as
# "native debug symbols" (Play Console > the release > the bundle > Native debug symbols).
# Output: src-tauri/gen/android/app/build/outputs/native-debug-symbols.zip
set -euo pipefail
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

OUT="src-tauri/gen/android/app/build/outputs/native-debug-symbols.zip"
STAGE="$(mktemp -d)"
found=0
for pair in aarch64-linux-android:arm64-v8a armv7-linux-androideabi:armeabi-v7a \
            i686-linux-android:x86 x86_64-linux-android:x86_64; do
  triple="${pair%%:*}"; abi="${pair##*:}"
  lib="src-tauri/target/$triple/release/libhalo_lib.so"
  [ -f "$lib" ] || continue
  mkdir -p "$STAGE/$abi"
  cp "$lib" "$STAGE/$abi/"
  found=$((found + 1))
done
[ "$found" -gt 0 ] || { echo "No release libraries found. Build first: pnpm tauri android build --aab" >&2; exit 1; }
mkdir -p "$(dirname "$OUT")"
rm -f "$OUT"
(cd "$STAGE" && zip -qr "$PWD/native-debug-symbols.zip" .) && mv "$STAGE/native-debug-symbols.zip" "$OUT"
echo "$OUT ($(du -h "$OUT" | cut -f1), $found ABIs)"
