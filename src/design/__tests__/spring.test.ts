import { describe, expect, it } from 'vitest';
import { simulateSpring, springEasing, springPeak, SPRING_FALLBACK_EASING } from '../spring';

describe('simulateSpring', () => {
  it('starts at 0 and finishes exactly at 1', () => {
    const values = simulateSpring({ duration: 160, dampingRatio: 1 });
    expect(values[0]).toBe(0);
    expect(values.at(-1)).toBe(1);
  });

  it('is monotonic when critically damped', () => {
    const values = simulateSpring({ duration: 160, dampingRatio: 1 });
    for (let index = 1; index < values.length; index += 1) {
      expect(values[index]).toBeGreaterThanOrEqual(values[index - 1] ?? 0);
    }
  });

  it('never overshoots a critically damped spring', () => {
    expect(springPeak({ duration: 160, dampingRatio: 1 })).toBeLessThanOrEqual(1.0001);
  });

  it('overshoots slightly when under-damped', () => {
    expect(springPeak({ duration: 320, dampingRatio: 0.9 })).toBeGreaterThan(1);
  });

  it('overshoots more as damping falls', () => {
    const sheet = springPeak({ duration: 320, dampingRatio: 0.9 });
    const emphasis = springPeak({ duration: 400, dampingRatio: 0.7 });
    expect(emphasis).toBeGreaterThan(sheet);
  });

  it('honours the requested stop count', () => {
    expect(simulateSpring({ duration: 160, dampingRatio: 1 }, 12)).toHaveLength(12);
  });

  it('clamps absurd stop counts to something usable', () => {
    expect(simulateSpring({ duration: 160, dampingRatio: 1 }, 0)).toHaveLength(2);
  });

  it('clamps damping ratios above 1 rather than producing NaN', () => {
    const values = simulateSpring({ duration: 200, dampingRatio: 4 });
    expect(values.every((value) => Number.isFinite(value))).toBe(true);
  });
});

describe('springEasing', () => {
  it('produces a CSS linear() easing string', () => {
    expect(springEasing({ duration: 160, dampingRatio: 1 })).toMatch(/^linear\(0\.000,.*1\.000\)$/);
  });

  it('contains no NaN', () => {
    expect(springEasing({ duration: 320, dampingRatio: 0.9 })).not.toContain('NaN');
  });

  it('exposes a reduced-motion-safe fallback curve', () => {
    expect(SPRING_FALLBACK_EASING).toMatch(/^cubic-bezier\(/);
  });
});
