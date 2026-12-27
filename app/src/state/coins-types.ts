import { EMPTY_COIN_LEDGER, type CoinLedger } from '@halo/game-utils';
import { EMPTY_PENDING, type CoinPending } from '../cloud/schema';

export interface CoinEntry {
  at: number;
  delta: number;
  reason: string;
}

export interface Persisted {
  ledger: CoinLedger;
  xpBoostRuns: number;
  coinBoostRuns: number;
  freezes: number;
  history: CoinEntry[];
  /** Changes not yet sent to the online account (only used while signed in). */
  cloud: CoinPending;
}

export const fresh = (): Persisted => ({
  ledger: EMPTY_COIN_LEDGER,
  xpBoostRuns: 0,
  coinBoostRuns: 0,
  freezes: 0,
  history: [],
  cloud: EMPTY_PENDING,
});

export type PurchaseResult =
  { ok: true } | { ok: false; reason: 'poor' | 'full' | 'game' | 'unknown' };
