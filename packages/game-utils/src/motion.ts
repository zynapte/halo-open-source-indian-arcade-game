/**
 * The player's "reduce motion" setting. The host sets it before a game mounts (one game runs at a time);
 * effects that only decorate (screen shake, particles) check it and do nothing.
 */
let reduced = false;

export function setMotionReduced(value: boolean): void {
  reduced = value;
}

export const motionReduced = (): boolean => reduced;
