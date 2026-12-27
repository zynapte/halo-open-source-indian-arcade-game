# iOS development

Needs macOS with Xcode and the [desktop setup](setup.md).

```bash
rustup target add aarch64-apple-ios aarch64-apple-ios-sim   # add x86_64-apple-ios for an Intel Mac simulator
pnpm icons
pnpm tauri ios dev                                          # pick a simulator or connected device
```

`pnpm ios:release` builds an unsigned IPA. `pnpm ios:release --open` opens Xcode.

Running on a physical device needs your own Apple development team: set it in Xcode's Signing settings and do not
commit that change.

Signed builds and store upload: [iOS release](../release/ios.md).
