import { describe, expect, it } from 'vitest';
import { formatFiat, formatGGP, formatGgpCompact } from '../money';

describe('formatGGP', () => {
  it('formats integer cents as grouped GGP with two decimals', () => {
    expect(formatGGP(1_245_000)).toBe('12,450.00 GGP');
  });

  it('formats zero', () => {
    expect(formatGGP(0)).toBe('0.00 GGP');
  });

  it('formats values below one GGP', () => {
    expect(formatGGP(45)).toBe('0.45 GGP');
  });

  it('formats negative amounts with a leading minus and absolute grouping', () => {
    expect(formatGGP(-1_245_000)).toBe('-12,450.00 GGP');
  });

  it('omits the currency suffix when asked for a bare number', () => {
    expect(formatGGP(1_245_000, { withSymbol: false })).toBe('12,450.00');
  });

  it('never emits more than two decimals', () => {
    expect(formatGGP(1_234_567)).toBe('12,345.67 GGP');
  });

  it('rejects non-finite input', () => {
    expect(() => formatGGP(Number.NaN)).toThrow(TypeError);
    expect(() => formatGGP(Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });
});

describe('formatFiat', () => {
  it('formats ZAR with the locale currency convention', () => {
    expect(formatFiat(1_245_000, 'ZAR')).toMatch(/^R\s?12[\s,]450[.,]00$/);
  });

  it('formats USD', () => {
    expect(formatFiat(1_245_000, 'USD')).toBe('$12,450.00');
  });

  it('formats EUR', () => {
    expect(formatFiat(500_000, 'EUR', 'en-IT')).toBe('€5,000.00');
  });

  it('throws for an unsupported fiat code at runtime', () => {
    expect(() => formatFiat(100, 'XYZ' as unknown as 'USD')).toThrow(TypeError);
  });
});

describe('formatGgpCompact', () => {
  it('abbreviates large amounts for stat tiles', () => {
    expect(formatGgpCompact(5_820_000_000)).toBe('58.2M GGP');
  });

  it('keeps thousands readable', () => {
    expect(formatGgpCompact(1_245_000)).toBe('12.5K GGP');
  });

  it('falls back to exact formatting below one thousand', () => {
    expect(formatGgpCompact(99_900)).toBe('999.00 GGP');
  });
});
