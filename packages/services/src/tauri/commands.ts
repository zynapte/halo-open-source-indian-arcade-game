import { call } from './ipc';
import type {
  CentralRow,
  Profile,
  ScoreRow,
  TopRow,
  SavedState,
  ScoreSubmitResult,
} from './ipc-types';

export async function profileList(): Promise<Profile[]> {
  return call<Profile[]>('profile_list');
}

export async function profileCreate(nickname: string, avatar: string): Promise<Profile> {
  return call<Profile>('profile_create', { nickname, avatar });
}

export async function profileUpdate(
  id: string,
  nickname: string,
  avatar: string,
): Promise<Profile> {
  return call<Profile>('profile_update', { id, nickname, avatar });
}

export async function profileDelete(id: string): Promise<void> {
  return call<void>('profile_delete', { id });
}

export async function settingsGetAll(): Promise<Record<string, string>> {
  return call<Record<string, string>>('settings_get_all');
}

export async function settingsSet(key: string, value: string): Promise<void> {
  return call<void>('settings_set', { key, value });
}

export async function scoreSubmit(params: {
  profileId: string;
  gameId: string;
  mode: string;
  score: number;
  seed: string;
  durationMs: number;
  direction: 'higher' | 'lower';
  metaJson?: string;
}): Promise<ScoreSubmitResult> {
  return call<ScoreSubmitResult>('score_submit', { input: params });
}

export async function scoreBest(
  profileId: string,
  gameId: string,
  mode: string,
  direction: 'higher' | 'lower',
): Promise<number | null> {
  return call<number | null>('score_best', { profileId, gameId, mode, direction });
}

export async function scoreHistory(
  profileId: string,
  gameId: string,
  mode: string,
  limit: number,
): Promise<ScoreRow[]> {
  return call<ScoreRow[]>('score_history', { profileId, gameId, mode, limit });
}

export async function scoreTop(
  gameId: string,
  mode: string,
  direction: 'higher' | 'lower',
  limit: number,
): Promise<TopRow[]> {
  return call<TopRow[]>('score_top', { gameId, mode, direction, limit });
}

export async function leaderboardCentral(limit: number): Promise<CentralRow[]> {
  return call<CentralRow[]>('leaderboard_central', { limit });
}

export async function stateSave(params: {
  profileId: string;
  gameId: string;
  mode: string;
  seed: string;
  stateJson: string;
}): Promise<void> {
  return call<void>('state_save', { input: params });
}

export async function stateLoad(profileId: string, gameId: string): Promise<SavedState | null> {
  return call<SavedState | null>('state_load', { profileId, gameId });
}

export async function stateClear(profileId: string, gameId: string): Promise<void> {
  return call<void>('state_clear', { profileId, gameId });
}

export async function kvGet(
  profileId: string,
  gameId: string,
  key: string,
): Promise<string | null> {
  return call<string | null>('kv_get', { profileId, gameId, key });
}

export async function kvSet(
  profileId: string,
  gameId: string,
  key: string,
  valueJson: string,
): Promise<void> {
  return call<void>('kv_set', { profileId, gameId, key, valueJson });
}

export async function kvRemove(profileId: string, gameId: string, key: string): Promise<void> {
  return call<void>('kv_remove', { profileId, gameId, key });
}

export async function statsIncrement(
  profileId: string,
  gameId: string,
  key: string,
  by: number,
): Promise<number> {
  return call<number>('stats_increment', { profileId, gameId, key, by });
}

export async function statsGetAll(
  profileId: string,
  gameId: string,
): Promise<Record<string, number>> {
  return call<Record<string, number>>('stats_get_all', { profileId, gameId });
}

export async function resetAllData(): Promise<void> {
  return call<void>('reset_all_data');
}
