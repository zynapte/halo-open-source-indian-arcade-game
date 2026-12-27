import { motionReduced } from '@halo/game-utils';
import type { Point } from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { CONFIG, getLevelTitle } from '../config';
import { segmentIntersectsCircle, sliceAngle } from './collision';
import { formatCompositeFactor } from './primes';
import { addFloatingText, addSplashParticles, addWallSplatter } from './spawner';
import type { FlyingTarget, GameState, HalfTarget, SliceAction } from './types';

function createHalves(target: FlyingTarget, angle: number, rng: Rng): [HalfTarget, HalfTarget] {
  const normalX = -Math.sin(angle);
  const normalY = Math.cos(angle);
  const impulse = 180 + rng.int(0, 60);

  const base = {
    x: target.x,
    y: target.y,
    radius: target.radius,
    value: target.value,
    kind: target.kind,
    isPrime: target.isPrime,
    isGolden: target.isGolden,
    sliceAngle: angle,
    alpha: 1,
    gravity: target.gravity,
  };

  return [
    {
      ...base,
      vx: target.vx + normalX * impulse,
      vy: target.vy + normalY * impulse,
      rotation: target.rotation,
      vRot: target.vRot + 3.5,
      isLeft: true,
    },
    {
      ...base,
      vx: target.vx - normalX * impulse,
      vy: target.vy - normalY * impulse,
      rotation: target.rotation,
      vRot: target.vRot - 3.5,
      isLeft: false,
    },
  ];
}

function checkLevelUp(state: GameState): void {
  const gained = state.wave + Math.floor(state.primesCut / 2);
  const calculated = (state.startLevel ?? 1) + gained;
  if (calculated > state.level) {
    state.level = calculated;
    state.levelAnnounceMs = 2400;
    const info = getLevelTitle(calculated);
    state.levelAnnounceTitle = `LEVEL ${calculated}: ${info.name.toUpperCase()}`;
    state.levelAnnounceSub = info.sub;
  }
}

function handlePrime(state: GameState, target: FlyingTarget, rng: Rng): SliceAction {
  state.primesCut += 1;
  state.currentStrokePrimes += 1;
  const combo = state.currentStrokePrimes;
  if (combo > state.maxCombo) state.maxCombo = combo;

  const mult = state.hasComebackBonus ? 1.5 : 1;
  let points = Math.round(CONFIG.basePrimeScore * combo * mult);
  if (target.isGolden) points += CONFIG.goldenPrimeBonus;
  state.score += points;

  checkLevelUp(state);

  let label = `+${points}`;
  if (combo >= 2) label += `  ${combo}× COMBO!`;
  if (target.isGolden) label = `★ GOLDEN! +${points} ★`;

  const color = target.isGolden ? CONFIG.colors.goldenStart : CONFIG.colors.primeStart;
  addFloatingText(state, label, { x: target.x, y: target.y - 20 }, color);
  addSplashParticles(
    state,
    { x: target.x, y: target.y },
    target.isGolden ? '#FFD700' : '#00F0FF',
    16,
  );
  addWallSplatter(
    state,
    { x: target.x, y: target.y },
    target.isGolden ? 'rgba(255,215,0,0.2)' : 'rgba(0,240,255,0.18)',
    rng,
  );

  return { type: 'prime', target, points, combo, isGolden: target.isGolden };
}

function handleComposite(state: GameState, target: FlyingTarget): SliceAction {
  state.compositesCut += 1;
  state.currentStrokePrimes = 0;
  state.shakeMagnitude = motionReduced() ? 0 : 14;
  state.shakeTimeMs = 300;

  if (state.shields > 0) {
    state.shields -= 1;
    addFloatingText(
      state,
      '🛡️ SHIELD SAVED STRIKE!',
      { x: target.x, y: target.y - 20 },
      CONFIG.colors.shield,
    );
    return { type: 'composite', target, factorNote: '', absorbed: true };
  }

  const factorNote = formatCompositeFactor(target.value);
  if (state.mode === 'blitz') {
    state.score = Math.max(0, state.score - CONFIG.blitzCompositePenalty);
    addFloatingText(
      state,
      `-${CONFIG.blitzCompositePenalty} (${factorNote})`,
      { x: target.x, y: target.y - 20 },
      CONFIG.colors.strikeRed,
    );
  } else {
    state.strikes += 1;
    addFloatingText(
      state,
      `STRIKE! (${factorNote})`,
      { x: target.x, y: target.y - 20 },
      CONFIG.colors.strikeRed,
    );
    if (state.strikes >= state.maxStrikes) state.status = 'gameover';
  }

  addSplashParticles(state, { x: target.x, y: target.y }, '#EF4444', 20);
  return { type: 'composite', target, factorNote, absorbed: false };
}

function handleSpecial(state: GameState, target: FlyingTarget): SliceAction {
  state.currentStrokePrimes = 0;
  if (target.kind === 'bomb') {
    state.shakeMagnitude = motionReduced() ? 0 : 24;
    state.shakeTimeMs = 400;
    if (state.shields > 0) {
      state.shields -= 1;
      addFloatingText(
        state,
        '🛡️ SHIELD ABSORBED BOMB!',
        { x: target.x, y: target.y - 20 },
        CONFIG.colors.shield,
      );
    } else if (state.mode !== 'blitz') {
      state.strikes += 1;
      addFloatingText(
        state,
        '💣 BOMB EXPLOSION! ✗',
        { x: target.x, y: target.y - 20 },
        CONFIG.colors.strikeRed,
      );
      if (state.strikes >= state.maxStrikes) state.status = 'gameover';
    }
    addSplashParticles(state, { x: target.x, y: target.y }, '#F97316', 30);
    return { type: 'bomb', target };
  }

  if (target.kind === 'freeze') {
    state.freezeMs = CONFIG.freezeDurationMs;
    addFloatingText(state, '❄️ TIME FREEZE!', { x: target.x, y: target.y - 20 }, '#38BDF8');
    return { type: 'freeze', target };
  }

  if (target.kind === 'frenzy') {
    state.frenzyMs = CONFIG.frenzyDurationMs;
    addFloatingText(state, '🔥 PRIME FRENZY!', { x: target.x, y: target.y - 20 }, '#F97316');
    return { type: 'frenzy', target };
  }

  state.shields += 1;
  addFloatingText(state, '🛡️ SHIELD UP!', { x: target.x, y: target.y - 20 }, '#10B981');
  return { type: 'shield', target };
}

export function slice(state: GameState, p1: Point, p2: Point, rng: Rng): SliceAction[] {
  if (state.status !== 'playing') return [];
  const actions: SliceAction[] = [];
  const angle = sliceAngle(p1, p2);

  for (const target of state.targets) {
    if (target.sliced) continue;
    if (!segmentIntersectsCircle(p1, p2, { x: target.x, y: target.y }, target.radius)) continue;

    target.sliced = true;
    target.sliceAngle = angle;
    target.halves = createHalves(target, angle, rng);

    if (target.kind !== 'number') {
      actions.push(handleSpecial(state, target));
    } else if (target.isPrime) {
      actions.push(handlePrime(state, target, rng));
    } else {
      actions.push(handleComposite(state, target));
    }
  }

  return actions;
}
