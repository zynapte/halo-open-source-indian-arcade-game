import type { AppServices, GameStorage } from '@halo/game-sdk';
import {
  BOOST_RUNS,
  COIN_RULES,
  coinsForRun,
  creditCoins,
  debitCoins,
  ledgerAt,
  shopItem,
  isPack,
  type CoinBreakdown,
  type CoinRun,
  type ShopItemId,
} from '@halo/game-utils';
import { balanceAfterSync, coinBalance, linkGuestCoins, type CoinTotals } from '../cloud/schema';
import { fresh, type CoinEntry, type PurchaseResult, type Persisted } from './coins-types';
import { appLives } from './lives.svelte';
import { POOL } from './lives-types';
import { appProfile } from './profile.svelte';

const STORAGE_KEY = 'coins';
const MAX_BOOST_RUNS = 9;
const HISTORY_LIMIT = 20;

let state = $state<Persisted>(fresh());
let storageRef: GameStorage | null = null;
/** The signed-in account, or null for a guest. */
let account: string | null = null;
const changeListeners = new Set<() => void>();

function persist(): void {
  void storageRef?.set(STORAGE_KEY, $state.snapshot(state)).catch(() => {});
  changeListeners.forEach((listener) => listener());
}

/** Remember coin changes for the online account (guests have nothing to sync yet). */
function track(earn: number, spend: number): void {
  if (!account) return;
  state.cloud = { ...state.cloud, earn: state.cloud.earn + earn, spend: state.cloud.spend + spend };
}

function log(delta: number, reason: string): void {
  state.history = [{ at: Date.now(), delta, reason }, ...state.history].slice(0, HISTORY_LIMIT);
}

/** Does the player already hold the most of this item? */
function atLimit(id: ShopItemId): boolean {
  if (id === 'streak-freeze') return state.freezes >= (shopItem(id)?.maxOwned ?? 0);
  if (id === 'xp-boost') return state.xpBoostRuns >= MAX_BOOST_RUNS;
  if (id === 'coin-boost') return state.coinBoostRuns >= MAX_BOOST_RUNS;
  return false;
}

function applyItem(id: ShopItemId): void {
  if (id === 'life') appLives.grantPurchased(POOL, 1);
  else if (id === 'refill') appLives.grantPurchased(POOL, 'fill');
  else if (isPack(id)) appLives.activatePack(shopItem(id)?.packMs ?? 0);
  else if (id === 'xp-boost')
    state.xpBoostRuns = Math.min(MAX_BOOST_RUNS, state.xpBoostRuns + BOOST_RUNS);
  else if (id === 'coin-boost')
    state.coinBoostRuns = Math.min(MAX_BOOST_RUNS, state.coinBoostRuns + BOOST_RUNS);
  else state.freezes += 1;
}

/** The player's central coin balance, shared by every game, plus what it has bought. */
export const appCoins = {
  get balance(): number {
    return state.ledger.balance;
  },
  get lifetimeEarned(): number {
    return state.ledger.lifetimeEarned;
  },
  get freezes(): number {
    return state.freezes;
  },
  get xpBoostRuns(): number {
    return state.xpBoostRuns;
  },
  get coinBoostRuns(): number {
    return state.coinBoostRuns;
  },
  get history(): CoinEntry[] {
    return state.history;
  },
  canAfford(cost: number): boolean {
    return state.ledger.balance >= cost;
  },

  async init(services: AppServices): Promise<void> {
    storageRef = services.storageFactory('__coins__');
    await this.refresh();
    appProfile.subscribe(() => void this.refresh());
  },

  async refresh(): Promise<void> {
    let saved: Persisted | null = null;
    try {
      saved = (await storageRef?.get<Persisted>(STORAGE_KEY)) ?? null;
    } catch {
      saved = null;
    }
    state = saved ? { ...fresh(), ...saved } : fresh();
    appLives.applyFreeze();
  },

  /** Pay for a finished run (the base reward, skill tier, time, personal best and daily bonus). */
  earnForRun(run: CoinRun): CoinBreakdown {
    const now = Date.now();
    const ledger = ledgerAt(state.ledger, now);
    const boosted = state.coinBoostRuns > 0;
    const out = coinsForRun(run, {
      boosted,
      earnedToday: ledger.earnedToday,
      packActive: appLives.packLeft > 0,
    });
    state.ledger = creditCoins(ledger, out.total, true, now);
    track(out.total, 0);
    if (boosted) state.coinBoostRuns -= 1;
    if (out.total > 0) log(out.total, 'run');
    persist();
    return out;
  },

  /** Coins for something other than a run (level ups, challenges): not part of the daily limit. */
  award(amount: number, reason: string): void {
    if (amount <= 0) return;
    state.ledger = creditCoins(state.ledger, amount, false, Date.now());
    track(amount, 0);
    log(amount, reason);
    persist();
  },

  /** True once per XP boost run; the caller doubles that run's XP. */
  takeXpBoost(): boolean {
    if (state.xpBoostRuns <= 0) return false;
    state.xpBoostRuns -= 1;
    persist();
    return true;
  },

  /** Used by the streak logic when a freeze covers a missed day. */
  useFreeze(): boolean {
    if (state.freezes <= 0) return false;
    state.freezes -= 1;
    log(0, 'freeze');
    persist();
    return true;
  },

  /**
   * An item won (not bought). Returns what the player really got: if they already hold the most of it, the
   * prize turns into coins so a win is never wasted.
   */
  grantItem(id: ShopItemId): { item: ShopItemId } | { coins: number } {
    const price = shopItem(id)?.cost ?? 0;
    if (atLimit(id)) {
      const coins = Math.round(price / 2);
      this.award(coins, 'prize');
      return { coins };
    }
    applyItem(id);
    log(0, id);
    persist();
    return { item: id };
  },

  purchase(id: ShopItemId, _gameId?: string | null): PurchaseResult {
    const item = shopItem(id);
    if (!item) return { ok: false, reason: 'unknown' };
    if (atLimit(id)) return { ok: false, reason: 'full' };
    const paid = debitCoins(state.ledger, item.cost);
    if (!paid) return { ok: false, reason: 'poor' };
    applyItem(id);
    state.ledger = paid;
    track(0, item.cost);
    log(-item.cost, id);
    persist();
    return { ok: true };
  },

  /** Called when the signed-in account changes; a first-time account receives the guest coins already earned. */
  setAccount(uid: string | null): void {
    account = uid;
    if (!uid) return;
    const guest = { lifetimeEarned: state.ledger.lifetimeEarned, balance: state.ledger.balance };
    state.cloud = linkGuestCoins(state.cloud, uid, guest);
    persist();
  },
  /** The account this device's coins are linked to (null before the first sign-in). */
  get linkedTo(): string | null {
    return state.cloud.linkedUid;
  },
  /** The player chose the account's progress: its coins replace this device's, and nothing is left to send. */
  adoptAccount(uid: string, totals: CoinTotals): void {
    account = uid;
    state.ledger = { ...state.ledger, balance: coinBalance(totals), lifetimeEarned: totals.earned };
    state.cloud = { earn: 0, spend: 0, linkedUid: uid };
    persist();
  },
  /** Coin changes waiting to be sent to the account. */
  get pending(): { earn: number; spend: number } {
    return { earn: state.cloud.earn, spend: state.cloud.spend };
  },
  /** The account totals arrived: they decide the balance (plus anything that changed meanwhile). */
  applyCloud(totals: CoinTotals, pushed: { earn: number; spend: number }): void {
    const balance = balanceAfterSync(totals, pushed, state.cloud);
    state.ledger = { ...state.ledger, balance };
    state.cloud = {
      ...state.cloud,
      earn: state.cloud.earn - pushed.earn,
      spend: state.cloud.spend - pushed.spend,
    };
    persist();
  },
  /** Run `listener` after every coin change (the cloud syncs shortly after). */
  subscribeChange(listener: () => void): () => void {
    changeListeners.add(listener);
    return () => changeListeners.delete(listener);
  },

  /** Level-up and challenge payouts, in one place. */
  rewards: {
    playerLevelUp: COIN_RULES.playerLevelUp,
    masteryLevelUp: COIN_RULES.masteryLevelUp,
    challengeClaim: COIN_RULES.challengeClaim,
    challengeBonus: COIN_RULES.challengeBonus,
  },
};

export type { CoinEntry, PurchaseResult } from './coins-types';
