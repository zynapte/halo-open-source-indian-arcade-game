use crate::error::AppResult;
use crate::p2p::{self, Advert, HostStarted, LocalAddr, P2pState};
use std::sync::Arc;
use tauri::{AppHandle, State};

type Shared<'a> = State<'a, Arc<P2pState>>;

#[tauri::command]
pub fn p2p_local_addrs() -> Vec<LocalAddr> {
    p2p::local_addrs()
}

#[tauri::command]
pub fn p2p_host_start(
    app: AppHandle,
    state: Shared<'_>,
    advert: Option<Advert>,
) -> AppResult<HostStarted> {
    let started = p2p::host_start(&app, &state)?;
    if let Some(mut advert) = advert {
        advert.port = started.port;
        // Discovery is best effort: guests can still join by code and address.
        let _ = p2p::host_advertise(&state, &advert);
    }
    Ok(started)
}

#[tauri::command]
pub fn p2p_host_stop(state: Shared<'_>) -> AppResult<()> {
    p2p::host_unadvertise(&state)?;
    p2p::host_stop(&state)
}

#[tauri::command]
pub fn p2p_discover_start(app: AppHandle, state: Shared<'_>) -> AppResult<()> {
    p2p::discover_start(&app, &state)
}

#[tauri::command]
pub fn p2p_discover_stop(state: Shared<'_>) -> AppResult<()> {
    p2p::discover_stop(&state)
}

#[tauri::command]
pub async fn p2p_connect(
    app: AppHandle,
    state: Shared<'_>,
    host: String,
    port: u16,
) -> AppResult<u32> {
    let state = Arc::clone(&state);
    tauri::async_runtime::spawn_blocking(move || p2p::connect(&app, &state, &host, port))
        .await
        .map_err(|e| crate::error::AppError::Invalid(e.to_string()))?
}

#[tauri::command]
pub fn p2p_send(state: Shared<'_>, conn_id: u32, data: String) -> AppResult<()> {
    p2p::send(&state, conn_id, &data)
}

#[tauri::command]
pub fn p2p_close(state: Shared<'_>, conn_id: u32) -> AppResult<()> {
    p2p::close_conn(&state, conn_id)
}
