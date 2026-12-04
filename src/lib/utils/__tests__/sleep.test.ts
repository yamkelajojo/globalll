import { describe, expect, it } from 'vitest';
import { sleep } from '../sleep';

describe('sleep', () => {
  it('resolves once the delay elapses', async () => {
    await expect(sleep(20)).resolves.toBeUndefined();
  });

  it('clamps to a near-zero delay in the test environment', async () => {
    const start = Date.now();
    await sleep(5_000);
    expect(Date.now() - start).toBeLessThan(1_000);
  });

  it('treats negative delays as zero', async () => {
    await expect(sleep(-10)).resolves.toBeUndefined();
  });
});
