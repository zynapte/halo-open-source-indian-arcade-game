#!/usr/bin/env bash
set -e

# ==============================================================================
# Nukkad Arcade: run the app on an Android device or emulator.
# Works on macOS, Linux, and Windows (WSL/Git-Bash).
#
#   pnpm android:dev                   live dev mode (hot reload)
#   pnpm android:dev -- --standalone   build and install an offline debug APK
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.."

echo "=================================================="
echo "  Nukkad Arcade — Cross-Platform Android Setup"
echo "=================================================="

OS="$(uname -s)"
case "$OS" in
  Darwin*)  PLATFORM="macOS" ;;
  Linux*)   PLATFORM="Linux" ;;
  MINGW*|MSYS*|CYGWIN*) PLATFORM="Windows" ;;
  *)        PLATFORM="Unknown ($OS)" ;;
esac
echo "Detected Platform: $PLATFORM"

# 1. Discover or Validate ANDROID_HOME
if [ -z "$ANDROID_HOME" ]; then
  if [ "$PLATFORM" = "macOS" ] && [ -d "$HOME/Library/Android/sdk" ]; then
    export ANDROID_HOME="$HOME/Library/Android/sdk"
  elif [ "$PLATFORM" = "Linux" ] && [ -d "$HOME/Android/Sdk" ]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
  elif [ -d "$LOCALAPPDATA/Android/Sdk" ]; then
    export ANDROID_HOME="$LOCALAPPDATA/Android/Sdk"
  fi
fi

if [ -z "$ANDROID_HOME" ] || [ ! -d "$ANDROID_HOME" ]; then
  echo "Error: Could not locate Android SDK."
  echo "Please install Android Studio (or Command-line tools) and set:"
  echo "  export ANDROID_HOME=/path/to/android/sdk"
  exit 1
fi
echo "Using ANDROID_HOME: $ANDROID_HOME"

# 2. Discover or Validate NDK_HOME
if [ -z "$NDK_HOME" ] && [ -d "$ANDROID_HOME/ndk" ]; then
  LATEST_NDK=$(ls -1 "$ANDROID_HOME/ndk" 2>/dev/null | sort -V | tail -n 1)
  if [ -n "$LATEST_NDK" ]; then
    export NDK_HOME="$ANDROID_HOME/ndk/$LATEST_NDK"
  fi
fi

if [ -z "$NDK_HOME" ] || [ ! -d "$NDK_HOME" ]; then
  echo "Error: Android NDK not found in $ANDROID_HOME/ndk."
  echo "Please install NDK via Android Studio (SDK Manager -> SDK Tools -> NDK (Side by side))."
  exit 1
fi
echo "Using NDK_HOME: $NDK_HOME"

# 3. Discover or Validate JAVA_HOME
if [ -z "$JAVA_HOME" ]; then
  if [ "$PLATFORM" = "macOS" ]; then
    if [ -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]; then
      export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
    elif command -v /usr/libexec/java_home >/dev/null 2>&1; then
      export JAVA_HOME="$(/usr/libexec/java_home -v 17 2>/dev/null || /usr/libexec/java_home 2>/dev/null)"
    fi
  elif [ "$PLATFORM" = "Linux" ]; then
    if [ -d "/opt/android-studio/jbr" ]; then
      export JAVA_HOME="/opt/android-studio/jbr"
    elif [ -d "/usr/lib/jvm/default-java" ]; then
      export JAVA_HOME="/usr/lib/jvm/default-java"
    elif [ -d "/usr/lib/jvm/java-17-openjdk" ]; then
      export JAVA_HOME="/usr/lib/jvm/java-17-openjdk"
    fi
  fi
fi

if [ -z "$JAVA_HOME" ] || [ ! -d "$JAVA_HOME" ]; then
  echo "Error: JAVA_HOME not detected. Please install JDK 17 (or use Android Studio bundled JBR) and set:"
  echo "  export JAVA_HOME=/path/to/jdk"
  exit 1
fi
echo "Using JAVA_HOME: $JAVA_HOME"

# Update PATH
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$JAVA_HOME/bin"

# 4. Check Node.js and pnpm
if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is required (>= 22.13). Please install Node.js."
  exit 1
fi
if ! command -v pnpm >/dev/null 2>&1; then
  echo "Error: pnpm is required. Install via: npm install -g corepack && corepack enable"
  exit 1
fi

# 5. Check Rust & Add Android Target
if ! command -v rustc >/dev/null 2>&1; then
  echo "Error: Rust is required. Install via https://rustup.rs"
  exit 1
fi

echo "Verifying Rust Android targets..."
for target in aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android; do
  if ! rustup target list --installed | grep -q "$target"; then
    echo "  Adding target: $target"
    rustup target add "$target"
  fi
done

# 6. Install npm dependencies if missing
if [ ! -d "node_modules" ]; then
  echo "Installing project dependencies..."
  pnpm install
fi

# 7. Check for Connected Device or Emulator
if ! command -v adb >/dev/null 2>&1; then
  echo "Error: adb not found in PATH."
  exit 1
fi

echo "Scanning for connected Android device or emulator..."
DEVICES=$(adb devices 2>/dev/null | grep -v "List of devices" | grep "device$" || true)

if [ -z "$DEVICES" ]; then
  echo "No active Android device detected!"
  EMULATOR_BIN="$ANDROID_HOME/emulator/emulator"
  if [ -x "$EMULATOR_BIN" ]; then
    AVDS=$("$EMULATOR_BIN" -list-avds 2>/dev/null || true)
    if [ -n "$AVDS" ]; then
      FIRST_AVD=$(echo "$AVDS" | head -n 1)
      echo "Starting AVD: $FIRST_AVD..."
      "$EMULATOR_BIN" -avd "$FIRST_AVD" -netdelay none -netspeed full >/dev/null 2>&1 &
      echo "Waiting for emulator..."
      adb wait-for-device
    else
      echo "No emulator AVD configured. Connect a phone or create an AVD in Android Studio."
      exit 1
    fi
  else
    echo "Connect an Android device with USB debugging enabled to proceed."
    exit 1
  fi
else
  echo "Connected device:"
  echo "$DEVICES"
fi

# 8. Initialize Tauri Android project if not already present
if [ ! -d "src-tauri/gen/android" ]; then
  echo "Initializing Tauri Android project..."
  pnpm tauri android init
fi

# 9. USB reverse port forwarding
echo "Setting up USB reverse port forwarding for Vite & HMR (ports 1420, 1421)..."
adb reverse tcp:1420 tcp:1420 2>/dev/null || true
adb reverse tcp:1421 tcp:1421 2>/dev/null || true

# 10. Launch the app
[ "${1:-}" = "--" ] && shift

if [ "${1:-}" = "--standalone" ] || [ "${1:-}" = "--build" ]; then
  echo "Building and installing standalone debug APK (embedded offline assets)..."
  pnpm icons
  pnpm tauri android build --debug --apk --target aarch64
  APK_PATH="src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk"
  if [ -f "$APK_PATH" ]; then
    if ! adb install -r "$APK_PATH"; then
      echo "Signature mismatch with the installed build. Uninstalling it (this erases its app data) and reinstalling..."
      adb uninstall com.zynapte.halo 2>/dev/null || true
      adb install -r "$APK_PATH"
    fi
    adb shell am start -n com.zynapte.halo/.MainActivity
    echo "Standalone APK installed and launched on device!"
  fi
else
  pnpm icons
  echo "Running 'pnpm tauri android dev' (HMR mode)..."
  echo "Tip: 'pnpm android:dev -- --standalone' installs an offline APK."
  echo "If install fails with INSTALL_FAILED_UPDATE_INCOMPATIBLE: adb uninstall com.zynapte.halo (erases app data)."
  pnpm tauri android dev
fi
