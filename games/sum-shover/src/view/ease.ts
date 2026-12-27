export function easeOutBack(t: number, overshoot = 1.70158): number {
  const c = overshoot + 1;
  const p = t - 1;
  return 1 + c * Math.pow(p, 3) + overshoot * Math.pow(p, 2);
}
