const IS_TEST = typeof window !== 'undefined' && window.__GGP_TEST_MODE__ === true;

const TEST_MAX_DELAY_MS = 5;

export const sleep = (ms: number): Promise<void> => {
  const delay = Math.max(0, ms);
  const effective = IS_TEST ? Math.min(delay, TEST_MAX_DELAY_MS) : delay;
  return new Promise((resolve) => {
    setTimeout(resolve, effective);
  });
};

export const randomLatency = (min = 200, max = 500): number =>
  Math.round(min + Math.random() * (max - min));

export const simulateLatency = (min?: number, max?: number): Promise<void> =>
  sleep(randomLatency(min, max));
