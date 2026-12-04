import { describe, expect, it } from 'vitest';
import {
  convertSchema,
  parseGgpAmountToCents,
  profileSchema,
  signInSchema,
  signUpSchema,
  topupSchema,
  transferSchema,
} from '../schemas';

const validSignUp = {
  firstName: 'Amara',
  lastName: 'Nkosi',
  email: 'amara@ggp.app',
  country: 'ZA',
  preferredFiat: 'ZAR' as const,
  password: 'demo1234',
  confirmPassword: 'demo1234',
  acceptTerms: true as const,
};

describe('parseGgpAmountToCents', () => {
  it('parses whole units', () => {
    expect(parseGgpAmountToCents('120')).toBe(12_000);
  });

  it('parses decimals into minor units', () => {
    expect(parseGgpAmountToCents('12.4')).toBe(1_240);
    expect(parseGgpAmountToCents('12.45')).toBe(1_245);
    expect(parseGgpAmountToCents('0.07')).toBe(7);
  });

  it('strips grouping commas', () => {
    expect(parseGgpAmountToCents('1,245.00')).toBe(124_500);
  });

  it('rejects more than two decimals and non-numeric input', () => {
    expect(parseGgpAmountToCents('1.234')).toBeNaN();
    expect(parseGgpAmountToCents('abc')).toBeNaN();
    expect(parseGgpAmountToCents('')).toBeNaN();
    expect(parseGgpAmountToCents('-5')).toBeNaN();
  });
});

describe('signInSchema', () => {
  it('accepts a valid pair', () => {
    expect(signInSchema.safeParse({ email: 'demo@ggp.app', password: 'demo1234' }).success).toBe(true);
  });

  it('rejects a malformed email', () => {
    const result = signInSchema.safeParse({ email: 'demo', password: 'demo1234' });
    expect(result.success).toBe(false);
  });

  it('rejects an empty password', () => {
    const result = signInSchema.safeParse({ email: 'demo@ggp.app', password: '' });
    expect(result.success).toBe(false);
  });
});

describe('signUpSchema', () => {
  it('accepts a complete valid payload', () => {
    expect(signUpSchema.safeParse(validSignUp).success).toBe(true);
  });

  it('flags mismatched passwords on the confirm field', () => {
    const result = signUpSchema.safeParse({ ...validSignUp, confirmPassword: 'other1234' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === 'confirmPassword')).toBe(true);
    }
  });

  it('requires a short password to be rejected', () => {
    expect(signUpSchema.safeParse({ ...validSignUp, password: 'short', confirmPassword: 'short' }).success).toBe(
      false,
    );
  });

  it('requires accepted terms', () => {
    expect(signUpSchema.safeParse({ ...validSignUp, acceptTerms: false }).success).toBe(false);
  });

  it('rejects an unsupported fiat code', () => {
    expect(signUpSchema.safeParse({ ...validSignUp, preferredFiat: 'JPY' }).success).toBe(false);
  });
});

describe('transferSchema', () => {
  it('accepts a recipient with two decimal places', () => {
    expect(transferSchema.safeParse({ recipient: 'lucas@ggp.app', amountGgp: '12.45' }).success).toBe(true);
  });

  it('rejects three decimal places', () => {
    expect(transferSchema.safeParse({ recipient: 'lucas@ggp.app', amountGgp: '12.456' }).success).toBe(false);
  });

  it('rejects an over-long note', () => {
    const result = transferSchema.safeParse({
      recipient: 'lucas@ggp.app',
      amountGgp: '1',
      note: 'x'.repeat(141),
    });
    expect(result.success).toBe(false);
  });
});

describe('topupSchema and convertSchema', () => {
  it('validates top-up amounts', () => {
    expect(topupSchema.safeParse({ amountGgp: '250' }).success).toBe(true);
    expect(topupSchema.safeParse({ amountGgp: '0.001' }).success).toBe(false);
  });

  it('validates conversion direction', () => {
    expect(convertSchema.safeParse({ amountGgp: '10', direction: 'ggp_to_fiat' }).success).toBe(true);
    expect(convertSchema.safeParse({ amountGgp: '10', direction: 'sideways' }).success).toBe(false);
  });
});

describe('profileSchema', () => {
  it('requires an ISO country code', () => {
    expect(
      profileSchema.safeParse({ displayName: 'Amara Nkosi', country: 'ZA', preferredFiat: 'ZAR', locale: 'en-ZA' })
        .success,
    ).toBe(true);
    expect(
      profileSchema.safeParse({ displayName: 'Amara Nkosi', country: 'z.a', preferredFiat: 'ZAR', locale: 'en-ZA' })
        .success,
    ).toBe(false);
  });
});
