import type { Unsubscribe } from './context';
export type SwipeDirection = 'up' | 'down' | 'left' | 'right';

export type InputEvent =
  | { type: 'tap'; x: number; y: number }
  | { type: 'swipe'; direction: SwipeDirection; velocity: number; x: number; y: number }
  | { type: 'dragStart'; x: number; y: number; dx: number; dy: number }
  | { type: 'dragMove'; x: number; y: number; dx: number; dy: number }
  | { type: 'dragEnd'; x: number; y: number; dx: number; dy: number }
  | { type: 'longPress'; x: number; y: number }
  /** A finger went down / came up, whatever the gesture turns into. Lets games react to holding. */
  | { type: 'press'; x: number; y: number }
  | { type: 'release'; x: number; y: number }
  | { type: 'key'; key: string; pressed: boolean }; // dev harness / desktop only

export interface InputService {
  on<T extends InputEvent['type']>(
    type: T,
    handler: (e: Extract<InputEvent, { type: T }>) => void,
  ): () => void;
  setEnabled(enabled: boolean): void;
}

export type HapticKind = 'tap' | 'selection' | 'success' | 'warning' | 'error' | 'heavy';

export interface HapticsService {
  play(kind: HapticKind): void;
}

export interface AudioService {
  load(id: string, url: string): Promise<void>;
  play(id: string, opts?: { volume?: number; rate?: number }): void;
  playTone(
    frequencyHz: number,
    durationMs: number,
    opts?: { type?: OscillatorType; volume?: number },
  ): void;
  music(id: string | null, opts?: { loop?: boolean; fadeMs?: number }): void;
  stopAll(): void;
}

export interface GameStorage {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface ScoreEntry {
  score: number;
  durationMs: number;
  createdAt: number;
  seed: string;
}

export interface ReadonlyScoreService {
  best(mode: string): Promise<number | null>;
  history(mode: string, limit: number): Promise<ScoreEntry[]>;
}

export interface Rng {
  next(): number; // [0, 1)
  int(minInclusive: number, maxInclusive: number): number;
  chance(probability: number): boolean;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[]; // returns a new array (Fisher-Yates)
  fork(label: string): Rng; // independent deterministic child stream
}

export interface Logger {
  debug(msg: string, data?: unknown): void;
  info(msg: string, data?: unknown): void;
  warn(msg: string, data?: unknown): void;
  error(msg: string, data?: unknown): void;
}

export interface ThemeTokens {
  accent: string; // the game's own accent from its manifest
  colors: {
    bg: string;
    surface: string;
    surface2: string;
    text: string;
    textMuted: string;
    success: string;
    warning: string;
    danger: string;
    accent2: string;
  };
  reducedMotion: boolean;
}

// Shell-only and shared service models
export interface Profile {
  id: string;
  nickname: string;
  avatar: string;
  createdAt: number;
}

export interface SettingsMap {
  active_profile_id: string;
  music_volume: number;
  sfx_volume: number;
  haptics_enabled: boolean;
  reduce_motion: 'system' | 'on' | 'off';
  language: string;
  /** `system` follows the device's light/dark setting. */
  theme: 'system' | 'dark' | 'light';
  debug_enabled: boolean;
  /** When the app was first opened on this device (ms); 0 until then. Starts the unlimited-lives week. */
  first_run_at: number;
  /** Share anonymous usage data and crash reports (Firebase Analytics and Crashlytics). */
  analytics_enabled: boolean;
  /** Notify when a life is back. */
  notify_lives: boolean;
  /** Receive push messages (news, events). */
  notify_push: boolean;
}

export interface ScoreCardData {
  score: number;
  gameName: string;
  mode: string;
  isPersonalBest: boolean;
  bestScore?: number;
  nickname: string;
  accent: string;
}

/** Everything needed to draw a shareable badge image. */
export interface BadgeCardData {
  title: string;
  description: string;
  /** Level number shown on the medal. */
  level: number;
  color: string;
  rarity: string;
  /** Short label such as "PLAYER LEVEL" or the game name. */
  subtitle: string;
  milestone: boolean;
  nickname: string;
}

export interface ProfileService {
  list(): Promise<Profile[]>;
  active(): Profile;
  setActive(id: string): Promise<void>;
  create(nickname: string, avatar: string): Promise<Profile>;
  update(id: string, nickname: string, avatar: string): Promise<Profile>;
  remove(id: string): Promise<void>;
}

export interface SettingsService {
  get<K extends keyof SettingsMap>(key: K): SettingsMap[K];
  set<K extends keyof SettingsMap>(key: K, value: SettingsMap[K]): Promise<void>;
  subscribe(cb: () => void): () => void;
}

export interface EntitlementService {
  isUnlocked(gameId: string): boolean;
}

export interface ShareService {
  shareScore(card: ScoreCardData): Promise<'shared' | 'copied' | 'failed'>;
  shareBadge(card: BadgeCardData): Promise<'shared' | 'copied' | 'failed'>;
  /** Share plain text through the OS share sheet (used for friend invites). */
  shareText(invite: InviteText): Promise<'shared' | 'copied' | 'failed'>;
}

// --- Local multiplayer (same Wi-Fi / hotspot) -------------------------------------------

export type NetworkKind = 'lan' | 'none';

/** What this device can currently reach. `lan` means a private IPv4 address exists (Wi-Fi, hotspot, ethernet). */
export interface NetworkInfo {
  kind: NetworkKind;
  addrs: { iface: string; ip: string }[];
}

/** A joinable room, either hosted here or found nearby. */
export interface RoomInfo {
  code: string;
  hostName: string;
  /** Game the room was opened for, or null for a free lobby. */
  gameId: string | null;
  maxPlayers: number;
  /** Addresses to try, best first. */
  addrs: string[];
  port: number;
}

export interface PeerInfo {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  /** Round-trip time to the host in ms; null until measured. */
  rttMs: number | null;
}

export interface P2PMessage {
  type: string;
  payload: unknown;
  from: string;
}

/**
 * One live room, as seen by a game. The host is authoritative: guests send to the host, and
 * the host relays. Message types starting with "halo." are reserved for the infrastructure.
 */
export interface P2PSession {
  readonly role: 'host' | 'guest';
  readonly selfId: string;
  readonly room: RoomInfo;
  peers(): PeerInfo[];
  /** Send to one peer (`to`) or everyone else. Guests reach other guests through the host. */
  send(type: string, payload: unknown, to?: string): void;
  on(type: string, handler: (message: P2PMessage) => void): Unsubscribe;
  onPeers(handler: (peers: PeerInfo[]) => void): Unsubscribe;
  onClose(handler: (reason: string) => void): Unsubscribe;
  leave(): void;
}

export interface P2PService {
  network(): Promise<NetworkInfo>;
  /** Open a room others can find and join. */
  host(opts: { gameId: string | null; maxPlayers: number }): Promise<P2PSession>;
  /** Watch for nearby rooms. The callback gets the full current list each time it changes. */
  discover(onChange: (rooms: RoomInfo[]) => void): Unsubscribe;
  join(room: RoomInfo): Promise<P2PSession>;
  /** Join without discovery: the fallback when mDNS is blocked. */
  joinAddress(host: string, port: number): Promise<P2PSession>;
}

export interface InviteText {
  title: string;
  text: string;
}
