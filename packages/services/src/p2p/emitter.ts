import type { P2PMessage, PeerInfo, Unsubscribe } from '@halo/game-sdk';

/** Handler bookkeeping shared by host and guest sessions. */
export class SessionEvents {
  private readonly byType = new Map<string, Set<(m: P2PMessage) => void>>();
  private readonly peerHandlers = new Set<(p: PeerInfo[]) => void>();
  private readonly closeHandlers = new Set<(reason: string) => void>();
  closed = false;

  on(type: string, handler: (m: P2PMessage) => void): Unsubscribe {
    const set = this.byType.get(type) ?? new Set();
    set.add(handler);
    this.byType.set(type, set);
    return () => set.delete(handler);
  }

  onPeers(handler: (p: PeerInfo[]) => void): Unsubscribe {
    this.peerHandlers.add(handler);
    return () => this.peerHandlers.delete(handler);
  }

  onClose(handler: (reason: string) => void): Unsubscribe {
    this.closeHandlers.add(handler);
    return () => this.closeHandlers.delete(handler);
  }

  message(m: P2PMessage): void {
    this.byType.get(m.type)?.forEach((h) => h(m));
  }

  peers(list: PeerInfo[]): void {
    this.peerHandlers.forEach((h) => h(list));
  }

  /** Fires once; later calls are ignored. Returns true the first time. */
  close(reason: string): boolean {
    if (this.closed) return false;
    this.closed = true;
    this.closeHandlers.forEach((h) => h(reason));
    return true;
  }
}
