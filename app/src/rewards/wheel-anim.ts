import { stopAngle, WHEEL } from '@halo/game-utils';

export const SLICE_DEG = 360 / WHEEL.length;
export const NUM_LEDS = 24;

export const CRUISE_SPEED = 0.92;
export const ACCEL_DURATION_MS = 350;
export const DECEL_EXPONENT = 2.8;
export const MIN_SPIN_MS = 250;
export const AUTO_STOP_MS = 14000;

/** Quartic-like deceleration with terminal settle micro-wobble */
export function easeDecel(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const decel = 1 - Math.pow(1 - t, DECEL_EXPONENT);
  if (t > 0.93) {
    const settleT = (t - 0.93) / 0.07;
    const wobble = Math.sin(settleT * Math.PI) * 0.0016;
    return decel + wobble;
  }
  return decel;
}

export interface StopPlan {
  targetRot: number;
  durationMs: number;
}

/** Calculates target angle and deceleration duration matching current cruise speed */
export function calcStopTarget(currentRot: number, targetIndex: number, extraTurns = 2): StopPlan {
  const baseTarget = stopAngle(targetIndex);
  const currentMod = ((currentRot % 360) + 360) % 360;
  let forwardDelta = (baseTarget - currentMod + 360) % 360;
  if (forwardDelta < 90) {
    forwardDelta += 360;
  }
  const deltaRot = extraTurns * 360 + forwardDelta;
  const targetRot = currentRot + deltaRot;
  const durationMs = Math.round((DECEL_EXPONENT * deltaRot) / CRUISE_SPEED);
  return { targetRot, durationMs };
}

export interface PointerState {
  angle: number;
  vel: number;
  lastTickTime: number;
}

export interface RotDelta {
  current: number;
  last: number;
}

/** Updates pointer oscillation and triggers audio ticks when crossing slice pegs */
export function stepPointer(
  rot: RotDelta,
  state: PointerState,
  now: number,
  onTick: (vol: number) => void,
): PointerState {
  let { angle, vel, lastTickTime } = state;
  const dRot = rot.current - rot.last;

  if (Math.floor(rot.current / SLICE_DEG) > Math.floor(rot.last / SLICE_DEG)) {
    angle = 18;
    vel = -0.3;
    if (now - lastTickTime >= 35) {
      onTick(Math.min(1.2, dRot / 3.5));
      lastTickTime = now;
    }
  } else {
    vel = (vel - 0.09 * angle) * 0.82;
    angle += vel * 16;
  }

  return { angle, vel, lastTickTime };
}

export interface DecelState {
  startTime: number;
  duration: number;
  startRot: number;
  targetRot: number;
}

export function calcSpinFrame(
  now: number,
  spinStartTime: number,
  lastFrameTime: number,
  rotation: number,
): { currentRot: number; activeLedAngle: number } {
  const elapsed = now - spinStartTime;
  const accel = Math.min(1, elapsed / ACCEL_DURATION_MS);
  const speed = CRUISE_SPEED * accel;
  const dt = Math.min(64, now - lastFrameTime);
  const currentRot = rotation + speed * dt;
  return { currentRot, activeLedAngle: (currentRot * 1.4) % 360 };
}

export function calcDecelFrame(
  now: number,
  decel: DecelState,
): { currentRot: number; activeLedAngle: number; isComplete: boolean } {
  const elapsed = now - decel.startTime;
  const progress = Math.min(1, elapsed / decel.duration);
  const currentRot = decel.startRot + (decel.targetRot - decel.startRot) * easeDecel(progress);
  return {
    currentRot,
    activeLedAngle: (currentRot * 1.4) % 360,
    isComplete: progress >= 1,
  };
}

export function ledCoord(i: number, numLeds: number): { x: number; y: number } {
  const angle = ((i * (360 / numLeds) - 90) * Math.PI) / 180;
  const r = 108;
  return {
    x: 120 + r * Math.cos(angle),
    y: 120 + r * Math.sin(angle),
  };
}
