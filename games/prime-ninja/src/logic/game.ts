import type { Rng } from '@halo/game-sdk';
import { getLevelTitle, CONFIG } from '../config';
import { slice } from './slice';
import { addFloatingText, spawnWave } from './spawner';
import type { FlyingTarget, GameState, SliceAction } from './types';

export { slice };

export function createGame(
  mode: string,
  seed: string,
  hasComebackBonus = false,
  maxStrikes: number = CONFIG.maxStrikes,
): GameState {
  const state: GameState = {
    mode,
    seed,
    status: 'playing',
    score: 0,
    level: 1,
    levelAnnounceMs: 2400,
    levelAnnounceTitle: 'LEVEL 1: APPRENTICE',
    levelAnnounceSub: 'Single Digits (2–10)',
    strikes: 0,
    maxStrikes,
    shields: hasComebackBonus ? 1 : 0,
    freezeMs: 0,
    frenzyMs: 0,
    hasComebackBonus,
    primesCut: 0,
    compositesCut: 0,
    maxCombo: 1,
    timeRemainingMs: mode === 'blitz' ? CONFIG.blitzDurationSec * 1000 : 0,
    wave: 0,
    nextWaveMs: 400,
    targets: [],
    floatingTexts: [],
    particles: [],
    splatters: [],
    shakeMagnitude: 0,
    shakeTimeMs: 0,
    currentStrokePrimes: 0,
    currentStrokePoints: 0,
  };
  if (hasComebackBonus) announceComeback(state);
  return state;
}

function announceComeback(state: GameState): void {
  state.levelAnnounceMs = 3200;
  state.levelAnnounceTitle = 'WELCOME BACK, NINJA!';
  state.levelAnnounceSub = 'Comeback Blessing: +1 Shield & 1.5× Score Boost Active!';
}

export function onStrokeEnd(state: GameState): void {
  state.currentStrokePrimes = 0;
}

function updateHalves(target: FlyingTarget, dtSec: number): void {
  if (!target.halves) return;
  for (const half of target.halves) {
    half.x += half.vx * dtSec;
    half.y += half.vy * dtSec;
    half.vy += half.gravity * 1.15 * dtSec;
    half.rotation += half.vRot * dtSec;
    half.alpha = Math.max(0, half.alpha - dtSec * 0.85);
  }
}

function handleTargetDrop(
  state: GameState,
  target: FlyingTarget,
  viewDim: { w: number; bottom: number },
  actions: SliceAction[],
): void {
  if (target.kind !== 'number' || !target.isPrime || target.penalized || state.mode === 'blitz')
    return;
  target.penalized = true;

  if (state.shields > 0) {
    state.shields -= 1;
    addFloatingText(
      state,
      '🛡️ SHIELD SAVED DROP!',
      { x: target.x, y: viewDim.bottom - 40 },
      CONFIG.colors.shield,
    );
    actions.push({ type: 'miss', target, absorbed: true });
    return;
  }

  state.strikes += 1;
  const clampedX = Math.max(60, Math.min(viewDim.w - 60, target.x));
  addFloatingText(
    state,
    `MISSED: ${target.value}! ✗`,
    { x: clampedX, y: viewDim.bottom - 40 },
    CONFIG.colors.strikeRed,
  );
  actions.push({ type: 'miss', target, absorbed: false });
  if (state.strikes >= state.maxStrikes) state.status = 'gameover';
}

function updateTargets(
  state: GameState,
  dtSec: number,
  viewDim: { w: number; bottom: number },
  actions: SliceAction[],
): void {
  for (let i = state.targets.length - 1; i >= 0; i -= 1) {
    const t = state.targets[i]!;
    if (!t.sliced) {
      t.x += t.vx * dtSec;
      t.y += t.vy * dtSec;
      t.vy += t.gravity * dtSec;
      t.rotation += t.vRot * dtSec;
      if (t.vy > 0) t.peaked = true;
      if (t.y > viewDim.bottom + 60 && t.peaked) {
        handleTargetDrop(state, t, viewDim, actions);
        state.targets.splice(i, 1);
      }
    } else {
      updateHalves(t, dtSec);
      if (t.halves && t.halves.every((h) => h.y > viewDim.bottom + 120 || h.alpha <= 0.05)) {
        state.targets.splice(i, 1);
      }
    }
  }
}

function updateVisuals(state: GameState, dtMs: number): void {
  const dtSec = dtMs / 1000;
  if (state.levelAnnounceMs > 0) state.levelAnnounceMs = Math.max(0, state.levelAnnounceMs - dtMs);
  if (state.freezeMs > 0) state.freezeMs = Math.max(0, state.freezeMs - dtMs);
  if (state.frenzyMs > 0) state.frenzyMs = Math.max(0, state.frenzyMs - dtMs);

  for (let i = state.floatingTexts.length - 1; i >= 0; i -= 1) {
    const ft = state.floatingTexts[i]!;
    ft.ageMs += dtMs;
    ft.y += ft.vy * dtSec;
    ft.alpha = Math.max(0, 1 - ft.ageMs / ft.lifespanMs);
    if (ft.ageMs >= ft.lifespanMs) state.floatingTexts.splice(i, 1);
  }

  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i]!;
    p.ageMs += dtMs;
    p.x += p.vx * dtSec;
    p.y += p.vy * dtSec;
    p.vy += 450 * dtSec;
    p.alpha = Math.max(0, 1 - p.ageMs / p.lifespanMs);
    if (p.ageMs >= p.lifespanMs) state.particles.splice(i, 1);
  }

  for (let i = state.splatters.length - 1; i >= 0; i -= 1) {
    const s = state.splatters[i]!;
    s.ageMs += dtMs;
    s.alpha = Math.max(0, 1 - s.ageMs / s.lifespanMs);
    if (s.ageMs >= s.lifespanMs) state.splatters.splice(i, 1);
  }
}

export function advance(
  state: GameState,
  dtMs: number,
  viewDim: { w: number; bottom: number },
  rng: Rng,
): SliceAction[] {
  if (state.status !== 'playing') {
    updateVisuals(state, dtMs);
    return [];
  }

  if (state.mode === 'blitz') {
    state.timeRemainingMs = Math.max(0, state.timeRemainingMs - dtMs);
    if (state.timeRemainingMs === 0) state.status = 'gameover';
  }

  state.nextWaveMs -= dtMs;
  if (state.nextWaveMs <= 0) spawnWave(state, viewDim, rng.fork(`wave-${state.wave}`));

  if (state.shakeTimeMs > 0) {
    state.shakeTimeMs -= dtMs;
    if (state.shakeTimeMs <= 0) state.shakeMagnitude = 0;
  }

  const speedScale = state.freezeMs > 0 ? 0.35 : 1;
  const actions: SliceAction[] = [];
  updateTargets(state, (dtMs / 1000) * speedScale, viewDim, actions);
  updateVisuals(state, dtMs);
  return actions;
}

/** A new run that begins at `level`, announced as such. */
export function atLevel(state: GameState, level: number): GameState {
  if (level <= 1) return state;
  const { name, sub } = getLevelTitle(level);
  const levelAnnounceTitle = `LEVEL ${level}: ${name.toUpperCase()}`;
  return { ...state, level, startLevel: level, levelAnnounceTitle, levelAnnounceSub: sub };
}
