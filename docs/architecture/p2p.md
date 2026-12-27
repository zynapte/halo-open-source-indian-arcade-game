# Local multiplayer (P2P) infrastructure

Phones on the same Wi-Fi (or one phone's hotspot) find each other and play directly, with no server.

## Layers

| Layer | Where | Job |
| --- | --- | --- |
| Native transport | `src-tauri/src/p2p/` | mDNS discovery (`_haloarcade._tcp`) and length-prefixed JSON frames over TCP. Moves opaque strings only. |
| `RawTransport` | `packages/services/src/p2p/link.ts` | The one platform seam. Tauri build: `tauri-transport.ts`. Tests and browser dev: `loopback.ts`. |
| Room protocol | `packages/services/src/p2p/` | hello / welcome / peers / app relay / heartbeat (`protocol.ts`, `host-session.ts`, `guest-session.ts`). |
| Service | `createP2PService` | `host`, `join`, `joinAddress`, `discover`, `network`. Exposed as `AppServices.p2pService`. |
| UI | `app/src/nearby/`, `app/src/state/p2p.svelte.ts` | Play with friends screen, lobby, QR, invite share. |

The host is authoritative: guests send to the host and the host relays. Max 8 players per room,
7 live connections per host. Message types starting with `halo.` are reserved.

## Using it from a game (next step)

```ts
const session = appP2P.session; // P2PSession | null, set once a room is open
session?.send('move', { col: 3 });        // everyone else
session?.send('move', { col: 3 }, peerId); // one peer
const off = session?.on('move', (m) => apply(m.from, m.payload));
```

To wire a game: expose the session on `GameContext` (e.g. `ctx.multiplayer`), add a lobby entry
that hosts with `gameId`, and keep game state deterministic from the room seed.

## No Wi-Fi

When no private IPv4 address exists the screen shows "Bring friends onto one network":
hotspot steps, a share-sheet invite (store link plus instructions) and a re-check button.
Once connected, hosts show a QR code and an invite link (`halo://join?...`) that carries the
address, so joining still works where mDNS is blocked. Guests can also type `ip:port`.

## Platform notes

- Android: `ACCESS_WIFI_STATE`, `CHANGE_WIFI_MULTICAST_STATE`; `MainActivity` holds a multicast lock (mDNS needs it).
- iOS: `NSLocalNetworkUsageDescription` and `NSBonjourServices` in `Info.plist`.
- Hotspot guests cannot always see each other over mDNS; the QR/address path covers that.

## Not done yet

- Deep-link registration for `halo://join` (the link format and parser exist).
- `GameContext` access and the first multiplayer game.
- Verifying discovery on real Android and iOS devices (desktop and unit tests only so far).
