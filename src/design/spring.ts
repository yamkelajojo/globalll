export interface SpringConfig {
  readonly duration: number;
  readonly dampingRatio: number;
}

const DEFAULT_STOPS = 40;
const SIMULATION_STEPS = 600;
const ANGULAR_SCALE = 8;

const clampDamping = (ratio: number): number => Math.min(Math.max(ratio, 0.1), 1);

const sampleProgress = (t: number, omega: number, zeta: number): number => {
  if (zeta >= 1) {
    return 1 - (1 + omega * t) * Math.exp(-omega * t);
  }
  const dampedOmega = omega * Math.sqrt(1 - zeta * zeta);
  const envelope = Math.exp(-zeta * omega * t);
  return 1 - envelope * (Math.cos(dampedOmega * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(dampedOmega * t));
};

export const simulateSpring = (config: SpringConfig, stops: number = DEFAULT_STOPS): number[] => {
  const stopCount = Math.max(2, Math.floor(stops));
  const durationSeconds = Math.max(config.duration, 1) / 1000;
  const zeta = clampDamping(config.dampingRatio);
  const omega = ANGULAR_SCALE / durationSeconds;
  const stepCount = stopCount - 1;

  const values: number[] = [];
  for (let index = 0; index <= stepCount; index += 1) {
    const ratio = index / stepCount;
    const value = index === 0 ? 0 : index === stepCount ? 1 : sampleProgress(ratio * durationSeconds, omega, zeta);
    values.push(Number(value.toFixed(4)));
  }
  return values;
};

export const springEasing = (config: SpringConfig): string =>
  `linear(${simulateSpring(config)
    .map((value) => value.toFixed(3))
    .join(', ')})`;

export const springPeak = (config: SpringConfig): number =>
  Math.max(...simulateSpring(config, SIMULATION_STEPS));

export const SPRING_FALLBACK_EASING = 'cubic-bezier(0.32, 0.72, 0, 1)';

export const CSS_LINEAR_EASING_FEATURE = 'linear()';
