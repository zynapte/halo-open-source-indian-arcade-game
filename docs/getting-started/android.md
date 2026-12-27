# Android development

Run and debug Nukkad Arcade on Android from macOS, Linux or Windows (WSL or Git Bash). Do the [setup](setup.md) first.

---

## 1. Quick start

```bash
pnpm android:dev
```

`scripts/android-dev.sh` finds the SDK, NDK and JDK, adds the Rust Android targets, picks a connected device or boots an
emulator, and starts `tauri android dev` with hot reload. For an offline debug APK:

```bash
pnpm android:dev -- --standalone
```

---

## 2. Setup by operating system

### Prerequisites Overview
| Component | Minimum Version | Installation / Notes |
|---|---|---|
| **Node.js** | `>= 22.13` | `node -v` |
| **pnpm** | version in `package.json` | `corepack enable` |
| **Rust** | Stable toolchain | Installed via [rustup.rs](https://rustup.rs) |
| **Android Studio** | Recent version (Ladybug+) | Provides SDK, NDK, and Java JBR |
| **Android SDK** | API Level 26+ (Android 8.0+) | Android SDK Platform 34 or 35 |
| **Android NDK** | Side-by-side (`27.x` or `28.x`) | Installed via SDK Manager |
| **JDK** | Java 17 or 21 | Android Studio's bundled JBR is recommended |

---

### macOS Setup

1. **Install Android Studio**:
   - Download from [developer.android.com/studio](https://developer.android.com/studio).
   - In **Settings → Languages & Frameworks → Android SDK**:
     - *SDK Platforms*: Install **Android 14 (API 34)** or **Android 15 (API 35)**.
     - *SDK Tools*: Check **Android SDK Platform-Tools**, **Android SDK Build-Tools**, **NDK (Side by side)**, and **Android SDK Command-line Tools (latest)**.
2. **Configure Shell Environment** (`~/.zshrc`):
   ```bash
   export ANDROID_HOME="$HOME/Library/Android/sdk"
   export NDK_HOME="$ANDROID_HOME/ndk/$(ls -1 "$ANDROID_HOME/ndk" | tail -1)"
   export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
   export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$JAVA_HOME/bin"
   ```
3. **Add Rust Android Targets**:
   ```bash
   rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
   ```

---

### Linux Setup (Ubuntu / Debian)

1. **Install Build Tools & Libraries**:
   ```bash
   sudo apt update
   sudo apt install -y build-essential curl wget file libssl-dev openjdk-17-jdk
   ```
2. **Install Android Studio or Command-line Tools**:
   Extract to `/opt/android-studio` or your home directory.
3. **Configure Shell Environment** (`~/.bashrc`):
   ```bash
   export ANDROID_HOME="$HOME/Android/Sdk"
   export NDK_HOME="$ANDROID_HOME/ndk/$(ls -1 "$ANDROID_HOME/ndk" | tail -1)"
   export JAVA_HOME="/opt/android-studio/jbr" # or /usr/lib/jvm/java-17-openjdk-amd64
   export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$JAVA_HOME/bin"
   ```
4. **Add Rust Android Targets**:
   ```bash
   rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
   ```

---

### Windows Setup (PowerShell / WSL2)

1. **Environment Variables** (System Properties → Environment Variables):
   - `ANDROID_HOME`: `%LOCALAPPDATA%\Android\Sdk`
   - `JAVA_HOME`: `C:\Program Files\Android\Android Studio\jbr`
   - `NDK_HOME`: `%LOCALAPPDATA%\Android\Sdk\ndk\<version>`
   - Add to `Path`: `%ANDROID_HOME%\platform-tools`, `%ANDROID_HOME%\cmdline-tools\latest\bin`, `%JAVA_HOME%\bin`
2. **Add Rust Targets in PowerShell**:
   ```powershell
   rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
   ```
3. Run the application:
   ```powershell
   pnpm tauri android dev
   ```

---

## 3. Connecting Android Devices

### Physical Android Phone (Recommended)
1. **Enable Developer Options**:
   - Open **Settings → About Phone**.
   - Tap **Build Number** 7 times until you see *"You are now a developer!"*.
2. **Enable USB Debugging**:
   - Go to **Settings → System → Developer Options**.
   - Toggle **USB Debugging** on.
3. **Connect to Machine**:
   - Plug phone in via USB cable.
   - On the phone screen, accept the prompt: *"Allow USB debugging from this computer?"* (check *Always allow*).
4. **Verify Connection**:
   ```bash
   adb devices
   ```
   You should see your device listed as `device` (not `unauthorized` or `offline`).

---

### Android Virtual Device (Emulator)
1. Open Android Studio → **Device Manager** (or Tools → Device Manager).
2. Click **Create Device**.
3. Choose a phone profile (e.g. **Pixel 8** or **Pixel 7**).
4. Select a system image: **API 34 (UpsideDownCake)** or **API 35** with **Google APIs** (ARM64 for Apple Silicon Mac, x86_64 for Intel/AMD).
5. Click **Finish**, then press the **Play** button to start the emulator.
6. Verify via `adb devices`:
   ```bash
   emulator-5554   device
   ```

---

## 4. Development & Build Commands

| Goal | Command |
|---|---|
| Run app in debug mode on connected device | `pnpm android:dev` |
| Build & run optimized Release APK on connected device | `HALO_ADMOB=false pnpm android:release` (keeps live ads off your device) |
| Build standalone Debug APK | `pnpm tauri android build --apk --debug` |
| Build signed Release AAB (Play Store) | `pnpm tauri android build --aab` |
| View Android native logs | `adb logcat \| grep -E "Nukkad Arcade\|tauri"` |
| Inspect WebView in Chrome | Open `chrome://inspect` in desktop Chrome |

---

## 5. Troubleshooting Cheat Sheet

| Symptom | Cause | Solution |
|---|---|---|
| `adb: device unauthorized` | Phone hasn't accepted host key | Unlock phone screen and tap "Always allow from this computer". Run `adb kill-server && adb start-server`. |
| `Cannot find NDK` / `NDK_HOME not set` | NDK not installed or path missing | Open Android Studio SDK Manager → SDK Tools → check **NDK (Side by side)**. Re-run `pnpm android:dev`. |
| `Unsupported class file major version` | Gradle/Java version mismatch | Set `JAVA_HOME` to JDK 17 or 21 (bundled in Android Studio JBR). Avoid JDK 8 or 11. |
| White screen on phone after launch | Phone cannot reach Vite dev server | Ensure phone and computer are on the same Wi-Fi, or run `adb reverse tcp:1420 tcp:1420` so phone can access `localhost:1420`. |
| `The webpage at tauri localhost is not available` | Dev APK launched when dev server was closed, or Wi-Fi dropped | 1) If using live dev mode, ensure `pnpm android:dev` is running and reverse ports via `adb reverse tcp:1420 tcp:1420`.<br>2) To run completely standalone and offline, run `pnpm android:dev -- --standalone`. |
| `pnpm tauri android dev` hangs on Gradle | First build downloads Gradle wrapper & dependencies | First build requires internet access to fetch Gradle distributions and maven artifacts. Allow 2–5 minutes. |
