import type { AppServices, GameStorage } from '@halo/game-sdk';
import {
  SEASON_CHALLENGES,
  WHEEL,
  applySeasonDaily,
  applySeasonRun,
  canClaimSeason,
  freshSeason,
  pickSegment,
  seasonAt,
  seasonKey,
  type SeasonChallenge,
  type SeasonRun,
  type SeasonState,
  type SpinReward,
} from '@halo/game-utils';
import { registry } from '../registry';
import { appCoins } from './coins.svelte';
import { appLives } from './lives.svelte';
import { track } from '../telemetry/analytics';
import { appProfile } from './profile.svelte';

const STORAGE_KEY = 'rewards';

interface Persisted {
  spins: number;
  season: SeasonState;
}

const fresh = (): Persisted => ({ spins: 0, season: freshSeason(seasonKey(Date.now())) });

/** What a spin paid, as the screen shows it. */
export interface SpinOutcome {
  index: number;
  reward: SpinReward;
  /** Set when the prize turned into coins because the player already held the most of that item. */
  converted?: number;
}

let state = $state<Persisted>(fresh());
let storageRef: GameStorage | null = null;

function persist(): void {
  void storageRef?.set(STORAGE_KEY, $state.snapshot(state)).catch(() => {});
}

/** The running season; rolls over at the start of a month. */
function season(): SeasonState {
  const current = seasonAt(state.season, Date.now());
  if (current !== state.season) state.season = current;
  return state.season;
}

/** A roll in [0, 1) from the system's secure random source, so spins cannot be steered. */
function roll(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return (buffer[0] ?? 0) / 2 ** 32;
}

function giveLifeEverywhere(amount: number): void {
  for (const { manifest } of registry) {
    if (manifest.status === 'live' && !manifest.debugOnly) {
      appLives.grantPurchased(manifest.id, amount);
    }
  }
}

/** Apply a prize to the player's stuff; returns the coins it turned into, if an item was already maxed out. */
function pay(reward: SpinReward): number | undefined {
  if (reward.kind === 'coins') appCoins.award(reward.amount, 'spin');
  else if (reward.kind === 'life') giveLifeEverywhere(reward.amount);
  else {
    const got = appCoins.grantItem(reward.item);
    return 'coins' in got ? got.coins : undefined;
  }
  return undefined;
}

/** Wheel spins and seasonal challenges. Daily challenges feed spins through `recordDailyBonus`. */
export const appRewards = {
  get spins(): number {
    return state.spins;
  },
  get season(): SeasonState {
    return season();
  },
  get challenges(): readonly SeasonChallenge[] {
    return SEASON_CHALLENGES;
  },
  /** Something worth opening the rewards screen for: a spin to use or a season prize to claim. */
  get attention(): boolean {
    const current = season();
    return state.spins > 0 || SEASON_CHALLENGES.some((c) => canClaimSeason(current, c));
  },

  async init(services: AppServices): Promise<void> {
    storageRef = services.storageFactory('__rewards__');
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
    season();
  },

  /** A finished run counts toward the season. */
  recordRun(run: SeasonRun): void {
    state.season = applySeasonRun(season(), run);
    persist();
  },

  /** The daily challenges were all finished today: a spin, and a day toward the season. */
  recordDailyBonus(): void {
    state.season = applySeasonDaily(season());
    state.spins += 1;
    persist();
  },

  /** Claim a finished seasonal challenge: coins now, spins for the wheel. */
  claimSeason(id: string): boolean {
    const c = SEASON_CHALLENGES.find((item) => item.id === id);
    const current = season();
    if (!c || !canClaimSeason(current, c)) return false;
    state.season = { ...current, claimed: [...current.claimed, c.id] };
    state.spins += c.spins;
    appCoins.award(c.coins, 'season');
    persist();
    return true;
  },

  /** Use one spin: pick a segment, pay the prize and return what happened (null with no spins). */
  spin(): SpinOutcome | null {
    if (state.spins <= 0) return null;
    state.spins -= 1;
    const index = pickSegment(roll());
    const reward = WHEEL[index]?.reward ?? WHEEL[0]!.reward;
    const converted = pay(reward);
    track('spin_wheel', { prize: WHEEL[index]?.id ?? 'unknown' });
    persist();
    return { index, reward, converted };
  },
};
