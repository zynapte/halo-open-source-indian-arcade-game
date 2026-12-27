import type { ColorIndex, DashState } from './types';

export interface SavedDashGame {
  player: {
    y: number;
    vy: number;
    color: ColorIndex;
  };
  score: number;
  starsCollected: number;
  cameraY: number;
  nextObstacleIndex: number;
}

export function serializeState(state: DashState): SavedDashGame | null {
  if (state.gameOver || !state.hasStarted) return null;
  return {
    player: {
      y: state.player.y,
      vy: state.player.vy,
      color: state.player.color,
    },
    score: state.score,
    starsCollected: state.starsCollected,
    cameraY: state.cameraY,
    nextObstacleIndex: state.nextObstacleIndex,
  };
}

function applyPlayerState(state: DashState, p: SavedDashGame['player']): void {
  state.player.y = p.y;
  state.player.vy = p.vy ?? 0;
  state.player.color = (p.color ?? 0) as ColorIndex;
}

export function restoreSavedState(state: DashState, saved: unknown): boolean {
  if (!saved || typeof saved !== 'object') return false;
  const s = saved as Partial<SavedDashGame>;
  if (!s.player || typeof s.player.y !== 'number') return false;

  applyPlayerState(state, s.player as SavedDashGame['player']);
  state.score = s.score ?? 0;
  state.starsCollected = s.starsCollected ?? 0;
  state.cameraY = s.cameraY ?? -350;
  state.nextObstacleIndex = s.nextObstacleIndex ?? 6;
  state.hasStarted = true;
  state.gameOver = false;
  return true;
}
