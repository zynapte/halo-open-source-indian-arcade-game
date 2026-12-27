use super::{EVT_PEER_FOUND, EVT_PEER_LOST};
use crate::error::{AppError, AppResult};
use mdns_sd::{ServiceDaemon, ServiceEvent, ServiceInfo};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tauri::{AppHandle, Emitter};

const SERVICE_TYPE: &str = "_haloarcade._tcp.local.";

/// Browsing and advertising share one daemon; dropping the handle stops both.
pub struct MdnsHandle {
    daemon: ServiceDaemon,
    advertised: Option<String>,
}

/// What a host announces. Everything rides in TXT records so no connection is needed to list rooms.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Advert {
    pub code: String,
    pub name: String,
    pub game_id: String,
    pub max_players: u8,
    pub port: u16,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct PeerFound {
    id: String,
    code: String,
    name: String,
    game_id: String,
    max_players: u8,
    addrs: Vec<String>,
    port: u16,
}

#[derive(Serialize, Clone)]
struct PeerLost {
    id: String,
}

fn invalid(e: impl std::fmt::Display) -> AppError {
    AppError::Invalid(e.to_string())
}

fn with_daemon<T>(
    state: &super::P2pState,
    work: impl FnOnce(&mut Option<MdnsHandle>) -> AppResult<T>,
) -> AppResult<T> {
    let mut guard = state.mdns.lock().map_err(invalid)?;
    work(&mut guard)
}

fn ensure(slot: &mut Option<MdnsHandle>) -> AppResult<&mut MdnsHandle> {
    if slot.is_none() {
        let daemon = ServiceDaemon::new().map_err(invalid)?;
        *slot = Some(MdnsHandle {
            daemon,
            advertised: None,
        });
    }
    slot.as_mut()
        .ok_or_else(|| AppError::Invalid("mdns unavailable".into()))
}

fn prop(info: &mdns_sd::ResolvedService, key: &str) -> String {
    info.get_property_val_str(key)
        .unwrap_or_default()
        .to_string()
}

/// Start listing nearby Nukkad Arcade hosts; results arrive as `p2p://peer-found` / `peer-lost` events.
pub fn discover_start(app: &AppHandle, state: &super::P2pState) -> AppResult<()> {
    let receiver = with_daemon(state, |slot| {
        ensure(slot)?.daemon.browse(SERVICE_TYPE).map_err(invalid)
    })?;
    let app = app.clone();
    std::thread::spawn(move || {
        while let Ok(event) = receiver.recv() {
            match event {
                ServiceEvent::ServiceResolved(info) => {
                    let found = PeerFound {
                        id: info.get_fullname().to_string(),
                        code: prop(&info, "code"),
                        name: prop(&info, "name"),
                        game_id: prop(&info, "game"),
                        max_players: prop(&info, "max").parse().unwrap_or(2),
                        addrs: info.get_addresses().iter().map(|a| a.to_string()).collect(),
                        port: info.get_port(),
                    };
                    let _ = app.emit(EVT_PEER_FOUND, found);
                }
                ServiceEvent::ServiceRemoved(_, fullname) => {
                    let _ = app.emit(EVT_PEER_LOST, PeerLost { id: fullname });
                }
                ServiceEvent::SearchStopped(_) => break,
                _ => {}
            }
        }
    });
    Ok(())
}

pub fn discover_stop(state: &super::P2pState) -> AppResult<()> {
    with_daemon(state, |slot| {
        if let Some(handle) = slot.as_ref() {
            let _ = handle.daemon.stop_browse(SERVICE_TYPE);
        }
        Ok(())
    })
}

/// Announce a hosted room so nearby devices can list it.
pub fn host_advertise(state: &super::P2pState, advert: &Advert) -> AppResult<()> {
    with_daemon(state, |slot| {
        let handle = ensure(slot)?;
        let host_label = format!("halo-{}.local.", advert.code.to_lowercase());
        let props: HashMap<String, String> = HashMap::from([
            ("code".into(), advert.code.clone()),
            ("name".into(), advert.name.clone()),
            ("game".into(), advert.game_id.clone()),
            ("max".into(), advert.max_players.to_string()),
        ]);
        let info = ServiceInfo::new(
            SERVICE_TYPE,
            &advert.code,
            &host_label,
            "",
            advert.port,
            props,
        )
        .map_err(invalid)?
        .enable_addr_auto();
        let fullname = info.get_fullname().to_string();
        handle.daemon.register(info).map_err(invalid)?;
        handle.advertised = Some(fullname);
        Ok(())
    })
}

pub fn host_unadvertise(state: &super::P2pState) -> AppResult<()> {
    with_daemon(state, |slot| {
        if let Some(handle) = slot.as_mut() {
            if let Some(name) = handle.advertised.take() {
                let _ = handle.daemon.unregister(&name);
            }
        }
        Ok(())
    })
}
