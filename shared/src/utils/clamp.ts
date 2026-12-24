/** Число в границах [lo, hi]; при hi < lo — lo. */
export function clamp(value: number, lo: number, hi: number): number {
  if (hi < lo) return lo;
  return Math.min(hi, Math.max(lo, value));
}
