use super::frames::{read_frame, write_frame};
use super::{net, P2pState, EVT_CONN_CLOSED, EVT_CONN_OPEN, EVT_MESSAGE, MAX_CONNECTIONS};
use crate::error::{AppError, AppResult};
use serde::Serialize;
use std::net::{Shutdown, SocketAddr, TcpListener, TcpStream, ToSocketAddrs};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

const CONNECT_TIMEOUT: Duration = Duration::from_secs(5);
#[cfg(target_os = "ios")]
const PROMPT_WAIT: Duration = Duration::from_secs(15);

pub struct ListenerHandle {
    stop: Arc<AtomicBool>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct ConnEvent {
    conn_id: u32,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct MessageEvent {
    conn_id: u32,
    data: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HostStarted {
    pub port: u16,
    pub addrs: Vec<net::LocalAddr>,
}

fn lock<T>(m: &Mutex<T>) -> AppResult<std::sync::MutexGuard<'_, T>> {
    m.lock().map_err(|e| AppError::Invalid(e.to_string()))
}

/// Register a stream, announce it, and start the thread that forwards its frames upward.
fn adopt(
    app: &AppHandle,
    state: &Arc<P2pState>,
    stream: TcpStream,
    announce: bool,
) -> AppResult<u32> {
    stream.set_nodelay(true)?;
    let reader = stream.try_clone()?;
    let id = state.next_conn.fetch_add(1, Ordering::Relaxed) + 1;
    lock(&state.conns)?.insert(id, Arc::new(Mutex::new(stream)));
    if announce {
        // Only accepted guests are announced; a connect() caller already gets the id back.
        let _ = app.emit(EVT_CONN_OPEN, ConnEvent { conn_id: id });
    }
    let (app, state) = (app.clone(), Arc::clone(state));
    std::thread::spawn(move || pump(app, state, id, reader));
    Ok(id)
}

fn pump(app: AppHandle, state: Arc<P2pState>, id: u32, mut reader: TcpStream) {
    while let Ok(Some(data)) = read_frame(&mut reader) {
        let _ = app.emit(EVT_MESSAGE, MessageEvent { conn_id: id, data });
    }
    if let Ok(mut conns) = state.conns.lock() {
        conns.remove(&id);
    }
    let _ = app.emit(EVT_CONN_CLOSED, ConnEvent { conn_id: id });
}

/// Start accepting guests on a random port. Returns where to reach this device.
pub fn host_start(app: &AppHandle, state: &Arc<P2pState>) -> AppResult<HostStarted> {
    host_stop(state)?;
    let listener = TcpListener::bind(("0.0.0.0", 0))?;
    let addr = listener.local_addr()?;
    listener.set_nonblocking(true)?;
    let stop = Arc::new(AtomicBool::new(false));
    *lock(&state.listener)? = Some(ListenerHandle {
        stop: Arc::clone(&stop),
    });
    let (app, state) = (app.clone(), Arc::clone(state));
    std::thread::spawn(move || accept_loop(app, state, listener, stop));
    Ok(HostStarted {
        port: addr.port(),
        addrs: net::local_addrs(),
    })
}

fn accept_loop(app: AppHandle, state: Arc<P2pState>, listener: TcpListener, stop: Arc<AtomicBool>) {
    while !stop.load(Ordering::Relaxed) {
        match listener.accept() {
            Ok((stream, _)) => {
                let full = state
                    .conns
                    .lock()
                    .map(|c| c.len() >= MAX_CONNECTIONS)
                    .unwrap_or(true);
                if full {
                    let _ = stream.shutdown(Shutdown::Both);
                } else {
                    let _ = stream.set_nonblocking(false);
                    let _ = adopt(&app, &state, stream, true);
                }
            }
            Err(_) => std::thread::sleep(Duration::from_millis(50)),
        }
    }
}

pub fn host_stop(state: &Arc<P2pState>) -> AppResult<()> {
    if let Some(handle) = lock(&state.listener)?.take() {
        handle.stop.store(true, Ordering::Relaxed);
    }
    Ok(())
}

#[cfg(not(target_os = "ios"))]
fn open(target: &SocketAddr) -> std::io::Result<TcpStream> {
    TcpStream::connect_timeout(target, CONNECT_TIMEOUT)
}

/// iOS answers "no route to host" at once while its local network prompt is still on screen, so keep trying
/// long enough for the player to tap Allow.
#[cfg(target_os = "ios")]
fn open(target: &SocketAddr) -> std::io::Result<TcpStream> {
    let deadline = std::time::Instant::now() + PROMPT_WAIT;
    loop {
        match TcpStream::connect_timeout(target, CONNECT_TIMEOUT) {
            Err(e)
                if e.kind() == std::io::ErrorKind::HostUnreachable
                    && std::time::Instant::now() < deadline =>
            {
                std::thread::sleep(Duration::from_millis(500));
            }
            other => return other,
        }
    }
}

/// Open a connection to a host. Resolves once the TCP handshake is done.
pub fn connect(app: &AppHandle, state: &Arc<P2pState>, host: &str, port: u16) -> AppResult<u32> {
    let target = (host, port)
        .to_socket_addrs()?
        .next()
        .ok_or_else(|| AppError::Invalid(format!("cannot resolve {host}")))?;
    let stream = open(&target)?;
    adopt(app, state, stream, false)
}

pub fn send(state: &Arc<P2pState>, conn_id: u32, data: &str) -> AppResult<()> {
    let stream = lock(&state.conns)?
        .get(&conn_id)
        .cloned()
        .ok_or_else(|| AppError::NotFound(format!("connection {conn_id}")))?;
    let mut guard = lock(&stream)?;
    write_frame(&mut *guard, data)?;
    Ok(())
}

pub fn close_conn(state: &Arc<P2pState>, conn_id: u32) -> AppResult<()> {
    if let Some(stream) = lock(&state.conns)?.remove(&conn_id) {
        let guard = lock(&stream)?;
        let _ = guard.shutdown(Shutdown::Both);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn frame_helpers_work_over_real_sockets() {
        let listener = TcpListener::bind(("127.0.0.1", 0)).expect("bind");
        let addr = listener.local_addr().expect("addr");
        let server = std::thread::spawn(move || {
            let (mut s, _) = listener.accept().expect("accept");
            read_frame(&mut s).expect("read")
        });
        let mut client = TcpStream::connect(addr).expect("connect");
        write_frame(&mut client, "hello").expect("write");
        assert_eq!(server.join().expect("join").as_deref(), Some("hello"));
    }
}
