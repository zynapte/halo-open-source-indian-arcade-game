#![deny(clippy::unwrap_used)]

mod commands;
mod db;
mod error;
mod models;
mod p2p;
mod util;

use std::sync::{Arc, Mutex};
use tauri::Manager;

pub struct AppState {
    pub db: Mutex<rusqlite::Connection>,
}

impl AppState {
    /// Run `work` with the locked connection; the lock is released on return.
    pub fn with_conn<T>(
        &self,
        work: impl FnOnce(&rusqlite::Connection) -> error::AppResult<T>,
    ) -> error::AppResult<T> {
        let conn = self
            .db
            .lock()
            .map_err(|e| error::AppError::Invalid(e.to_string()))?;
        work(&conn)
    }
}

/// Implemented in Swift (`gen/apple/Sources/halo/AppleAuthBridge.swift`): adds `window.HaloAuth` for Sign in with Apple.
#[cfg(target_os = "ios")]
extern "C" {
    fn halo_install_apple_auth(web_view: *mut std::ffi::c_void);
}

/// Implemented in `gen/apple/Sources/halo/AdBridge.swift`: adds `window.HaloAds` for rewarded ads.
#[cfg(all(target_os = "ios", feature = "admob"))]
extern "C" {
    fn halo_install_ads(web_view: *mut std::ffi::c_void);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_log::Builder::new().build())
        .plugin(tauri_plugin_haptics::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // QR scanning for joining a nearby room; only phones have the plugin.
            #[cfg(mobile)]
            app.handle().plugin(tauri_plugin_barcode_scanner::init())?;
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let conn = db::open(&dir.join("halo.db"))?;
            app.manage(Arc::new(p2p::P2pState::default()));
            app.manage(AppState {
                db: Mutex::new(conn),
            });
            #[cfg(target_os = "ios")]
            install_apple_auth(app);
            #[cfg(all(target_os = "ios", feature = "admob"))]
            install_ads(app);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::profiles::profile_list,
            commands::profiles::profile_create,
            commands::profiles::profile_update,
            commands::profiles::profile_delete,
            commands::settings::settings_get_all,
            commands::settings::settings_set,
            commands::scores::score_submit,
            commands::scores::score_best,
            commands::scores::score_history,
            commands::scores::score_top,
            commands::scores::leaderboard_central,
            commands::state::state_save,
            commands::state::state_load,
            commands::state::state_clear,
            commands::kv::kv_get,
            commands::kv::kv_set,
            commands::kv::kv_remove,
            commands::stats::stats_increment,
            commands::stats::stats_get_all,
            commands::settings::reset_all_data,
            commands::p2p::p2p_local_addrs,
            commands::p2p::p2p_host_start,
            commands::p2p::p2p_host_stop,
            commands::p2p::p2p_discover_start,
            commands::p2p::p2p_discover_stop,
            commands::p2p::p2p_connect,
            commands::p2p::p2p_send,
            commands::p2p::p2p_close,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

/// Hand the web view to the Swift side so the page can call `window.HaloAuth.signIn("apple", id)`.
#[cfg(target_os = "ios")]
fn install_apple_auth(app: &tauri::App) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.with_webview(|web_view| {
            // SAFETY: `inner()` is the WKWebView; the Swift function only uses it on the main thread, where
            // `with_webview` runs this closure.
            unsafe { halo_install_apple_auth(web_view.inner()) }
        });
    }
}

#[cfg(all(target_os = "ios", feature = "admob"))]
fn install_ads(app: &tauri::App) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.with_webview(|web_view| {
            // SAFETY: `inner()` is the WKWebView; the Swift function only uses it on the main thread, where
            // `with_webview` runs this closure.
            unsafe { halo_install_ads(web_view.inner()) }
        });
    }
}
