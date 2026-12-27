fn main() {
    // On iOS the Swift code in gen/apple (AppleAuthBridge.swift) provides `halo_install_apple_auth`. cargo also links the
    // cdylib there, which cannot see that symbol, so let the cdylib resolve it at load time. Xcode links the static library.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("ios") {
        println!("cargo:rustc-link-arg-cdylib=-Wl,-undefined,dynamic_lookup");
    }

    println!("cargo::rustc-check-cfg=cfg(mobile)");
    tauri_build::build()
}
