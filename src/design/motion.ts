import { springEasing, type SpringConfig } from './spring';

export const duration = {
  instant: 0,
  micro: 120,
  fast: 180,
  base: 250,
  deliberate: 350,
  slow: 500,
} as const;

export const easing = {
  decelerate: 'cubic-bezier(0.16, 1, 0.3, 1)',
  accelerate: 'cubic-bezier(0.7, 0, 0.84, 0)',
  standard: 'cubic-bezier(0.65, 0, 0.35, 1)',
  linear: 'linear',
} as const;

export const spring = {
  press: { duration: 160, dampingRatio: 1 } satisfies SpringConfig,
  sheet: { duration: 320, dampingRatio: 0.9 } satisfies SpringConfig,
  gesture: { duration: 280, dampingRatio: 0.82 } satisfies SpringConfig,
  emphasis: { duration: 400, dampingRatio: 0.7 } satisfies SpringConfig,
} as const;

export interface TimingAlias {
  readonly kind: 'timing';
  readonly durationMs: number;
  readonly easing: string;
  readonly css: string;
}

export interface SpringAlias {
  readonly kind: 'spring';
  readonly durationMs: number;
  readonly dampingRatio: number;
  readonly easing: string;
  readonly css: string;
}

export type MotionAlias = TimingAlias | SpringAlias;

const timing = (durationMs: number, easingCurve: string): TimingAlias => ({
  kind: 'timing',
  durationMs,
  easing: easingCurve,
  css: `${durationMs}ms ${easingCurve}`,
});

const springAlias = (config: SpringConfig): SpringAlias => {
  const easingCurve = springEasing(config);
  return {
    kind: 'spring',
    durationMs: config.duration,
    dampingRatio: config.dampingRatio,
    easing: easingCurve,
    css: `${config.duration}ms ${easingCurve}`,
  };
};

export const motion = {
  enter: timing(duration.deliberate, easing.decelerate),
  exit: timing(duration.fast, easing.accelerate),
  state: timing(duration.base, easing.standard),
  stage: timing(duration.deliberate, easing.standard),
  press: springAlias(spring.press),
  sheet: springAlias(spring.sheet),
  emphasis: springAlias(spring.emphasis),
  stagger: { delay: 35, cap: 210 },
} as const;

export const staggerDelay = (index: number): number =>
  Math.min(index * motion.stagger.delay, motion.stagger.cap);

export const translate = {
  enterLift: 10,
  itemLift: 8,
  focusLift: 4,
} as const;

export const scale = {
  press: 0.96,
  enterFrom: 0.98,
  cardFrom: 0.94,
  focusTo: 1.02,
  toggleFrom: 1.06,
} as const;

export const opacity = {
  hidden: 0,
  skeleton: 0.5,
  visible: 1,
} as const;

export const skeleton = {
  pulseMs: 800,
  css: `${duration.slow}ms ${easing.standard}`,
} as const;
