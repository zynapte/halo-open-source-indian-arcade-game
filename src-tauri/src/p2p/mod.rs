//! Local-network peer transport: mDNS discovery plus length-prefixed JSON frames over TCP.
//!
//! This layer is deliberately dumb. It moves opaque UTF-8 strings between devices and reports
//! who is nearby; the room protocol (hello, peers, relay, heartbeat) lives in TypeScript.

mod discovery;
mod frames;
mod net;
mod transport;

pub use discovery::{discover_start, discover_stop, host_advertise, host_unadvertise, Advert};
pub use net::{local_addrs, LocalAddr};
pub use transport::{close_conn, connect, host_start, host_stop, send, HostStarted};

use std::collections::HashMap;
use std::net::TcpStream;
use std::sync::atomic::AtomicU32;
use std::sync::{Arc, Mutex};

/// Events the transport emits to the web layer.
pub const EVT_PEER_FOUND: &str = "p2p://peer-found";
pub const EVT_PEER_LOST: &str = "p2p://peer-lost";
pub const EVT_CONN_OPEN: &str = "p2p://conn-open";
pub const EVT_MESSAGE: &str = "p2p://message";
pub const EVT_CONN_CLOSED: &str = "p2p://conn-closed";

/// Most devices a host will keep connected at once (host + 7 guests).
pub const MAX_CONNECTIONS: usize = 7;

/// Shared state for every P2P command; managed by Tauri.
#[derive(Default)]
pub struct P2pState {
    pub(crate) next_conn: AtomicU32,
    pub(crate) conns: Mutex<HashMap<u32, Arc<Mutex<TcpStream>>>>,
    pub(crate) listener: Mutex<Option<transport::ListenerHandle>>,
    pub(crate) mdns: Mutex<Option<discovery::MdnsHandle>>,
}
