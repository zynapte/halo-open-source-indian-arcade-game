# Setup

## Requirements
| Tool | Version | Needed for |
| --- | --- | --- |
| Node.js | 22.13 or newer | everything |
| pnpm | the version in `package.json` (`corepack enable` picks it up) | everything |
| Rust | latest stable ([rustup.rs](https://rustup.rs)) | desktop and mobile builds |
| Chrome or Chromium | any recent | `pnpm icons` (set `CHROME_PATH` if it is not found) |
| cargo-deny | `cargo install cargo-deny --locked` | `pnpm check:licenses`, part of `pnpm check` |

Web-only work (most games and UI) needs just Node and pnpm.

## Install and run
```bash
git clone https://github.com/zynapte/halo-open-source-indian-arcade-game.git
cd halo-open-source-indian-arcade-game
corepack enable
pnpm install
pnpm dev                    # launcher at http://localhost:1420
pnpm dev:game snake         # one game in the dev harness at http://localhost:3000
```

If `corepack` is not found (newer Node versions do not bundle it), run `npm install -g corepack` first.

No accounts or keys are needed. Without Firebase settings the app runs as a guest build.

## Desktop app (Tauri)
Install the system libraries for your OS, then Rust.

- **macOS:** `xcode-select --install`
- **Ubuntu / Debian:**
  ```bash
  sudo apt update
  sudo apt install -y build-essential curl wget file libssl-dev libgtk-3-dev \
    libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev patchelf
  ```
- **Fedora:**
  ```bash
  sudo dnf install webkit2gtk4.1-devel openssl-devel curl wget file gtk3-devel \
    libappindicator-gtk3-devel librsvg2-devel gcc-c++ make
  ```
- **Arch:** `sudo pacman -S --needed base-devel webkit2gtk-4.1 gtk3 curl wget openssl`
- **Windows:** install the Visual Studio C++ Build Tools ("Desktop development with C++"). WebView2 ships with
  Windows 10 and 11.

Icons are generated from `app-icon.svg` and are not committed, so generate them once before the first native build:

```bash
pnpm icons
pnpm tauri dev       # hot reload
pnpm tauri build     # release bundle
```

`pnpm tauri info` reports missing system dependencies.

Mobile: [Android](android.md), [iOS](ios.md).
