// Shared motion values, so a page, a step and a dialog move alike. styles.css repeats EASE_SOFT in its keyframes.

/** The soft ease-out of entrances: counters, the shell's intro, pop and list-row-in. */
export const EASE_SOFT = [0.2, 0.8, 0.2, 1] as const;

/** A price counting up: it sprints through most of the amount and then brakes for a long, clearly slower landing,
 *  ticking the last digits one by one. The braking adapts to the target: the final half-unit (the rounding threshold
 *  of the last digit) is crossed at 90% of the run whether the price is 100 or 13 334. */
export function countEase(target: number): (t: number) => number {
  // How much of the value may still be left when the last digit is about to land.
  const lastRemaining = Math.min(0.5 / Math.max(1, target), 0.05);
  const landingAt = 0.9;
  // Exponential decay e^(-a*t) normalized to 0..1: solve where the remaining share equals lastRemaining at landingAt.
  const remainder = (a: number) =>
    Math.exp(-a * landingAt) - lastRemaining - (1 - lastRemaining) * Math.exp(-a);
  let lo = 1e-6;
  let hi = 1;
  while (remainder(hi) > 0) hi *= 2;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (remainder(mid) > 0) lo = mid;
    else hi = mid;
  }
  const a = (lo + hi) / 2;
  const rest = Math.exp(-a);
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return (1 - Math.exp(-a * t)) / (1 - rest);
  };
}

/** A cross-fade: in a little slower than out. */
export const FADE_IN = { duration: 0.18, ease: "easeOut" } as const;
export const FADE_OUT = { duration: 0.15, ease: "easeIn" } as const;

/** The active pill gliding to its item (sidebar, bottom nav, wizard steps). */
export const PILL_SPRING = { type: "spring", stiffness: 400, damping: 34 } as const;
