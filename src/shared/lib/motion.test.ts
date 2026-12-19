import { describe, expect, it } from "vitest";

import { countEase } from "./motion";

// The visible number rounds to whole digits: its last digit lands when the remaining share of the target
// drops below half a unit.
function lastDigitLandsAt(ease: (t: number) => number, target: number) {
  const threshold = 1 - 0.5 / target;
  for (let step = 1; step <= 1000; step++) {
    const t = step / 1000;
    if (ease(t) >= threshold) return t;
  }
  return 1;
}

describe("countEase", () => {
  it("runs from 0 to exactly 1", () => {
    const ease = countEase(100);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
  });

  it("keeps the final digit for the last tenth of the run, whatever the price", () => {
    for (const target of [100, 500, 1334, 13334]) {
      const ease = countEase(target);
      expect(lastDigitLandsAt(ease, target)).toBeGreaterThan(0.89);
      expect(lastDigitLandsAt(ease, target)).toBeLessThanOrEqual(0.91);
    }
  });

  it("slows down steadily towards the end", () => {
    const ease = countEase(100);
    const step = (t: number) => ease(t + 0.02) - ease(t);
    expect(step(0.1)).toBeGreaterThan(step(0.5));
    expect(step(0.5)).toBeGreaterThan(step(0.8));
    expect(step(0.8)).toBeGreaterThan(step(0.96));
  });
});
