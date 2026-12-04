import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { exchangeRateService } from '../exchangeRateService';
import { mediaService } from '../mediaService';
import { regionService } from '../regionService';
import { userService } from '../userService';

describe('userService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('finds a member by id', async () => {
    const user = await userService.getUserById('usr_demo');
    expect(user?.displayName).toBe('Amara Nkosi');
  });

  it('returns null for unknown ids', async () => {
    await expect(userService.getUserById('usr_ghost')).resolves.toBeNull();
  });

  it('finds a member by email case-insensitively', async () => {
    const user = await userService.getUserByEmail('Mei@GGP.app');
    expect(user?.id).toBe('usr_mei');
  });

  it('lists members for the recipient picker, excluding the current user', async () => {
    const members = await userService.listMembers({ excludeUserId: 'usr_demo' });
    expect(members).toHaveLength(5);
    expect(members.some((member) => member.id === 'usr_demo')).toBe(false);
  });

  it('updates a profile', async () => {
    const updated = await userService.updateProfile('usr_demo', {
      displayName: 'Amara Z. Nkosi',
      preferredFiat: 'USD',
      country: 'ZA',
      locale: 'en-ZA',
    });
    expect(updated?.displayName).toBe('Amara Z. Nkosi');
    expect(updated?.preferredFiat).toBe('USD');
  });

  it('returns null when updating an unknown member', async () => {
    await expect(
      userService.updateProfile('usr_ghost', {
        displayName: 'Nobody',
        preferredFiat: 'USD',
        country: 'ZA',
        locale: 'en-ZA',
      }),
    ).resolves.toBeNull();
  });
});

describe('exchangeRateService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('lists all ten quotes', async () => {
    const rates = await exchangeRateService.getRates();
    expect(rates).toHaveLength(10);
  });

  it('finds a quote', async () => {
    const rate = await exchangeRateService.getRate('USD');
    expect(rate?.rate).toBe(0.054);
  });

  it('returns null for an unknown quote', async () => {
    await expect(exchangeRateService.getRate('JPY' as unknown as 'USD')).resolves.toBeNull();
  });

  it('converts GGP cents into fiat minor units', async () => {
    expect(await exchangeRateService.toFiatCents(100_000, 'USD')).toBe(5_400);
    expect(await exchangeRateService.toFiatCents(100_000, 'ZAR')).toBe(100_000);
    expect(await exchangeRateService.toFiatCents(100_000, 'INR')).toBe(452_000);
  });

  it('converts fiat minor units back into GGP cents', async () => {
    expect(await exchangeRateService.fromFiatCents(10_000, 'USD')).toBe(185_185);
  });

  it('returns null conversions for unknown quotes', async () => {
    await expect(exchangeRateService.toFiatCents(1_000, 'JPY' as unknown as 'USD')).resolves.toBeNull();
  });
});

describe('mediaService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('lists all three videos', async () => {
    await expect(mediaService.listMedia()).resolves.toHaveLength(3);
  });

  it('filters by category', async () => {
    const finance = await mediaService.listMedia('finance');
    expect(finance.map((item) => item.id)).toEqual(['med_finance']);
  });

  it('returns an empty list for a category with no content', async () => {
    await expect(mediaService.listMedia('global')).resolves.toEqual([]);
  });
});

describe('regionService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('lists five regions ordered by member count', async () => {
    const regions = await regionService.listRegions();
    expect(regions).toHaveLength(5);
    expect(regions[0]?.code).toBe('SSA');
    expect(regions.at(-1)?.code).toBe('SEA');
  });

  it('aggregates reach totals', async () => {
    const totals = await regionService.getReachTotals();
    expect(totals.membersCount).toBe(90_400 + 61_250 + 38_900 + 27_600 + 19_800);
    expect(totals.companiesFunded).toBe(34 + 28 + 21 + 14 + 11);
    expect(totals.totalFundedGgpCents).toBe(
      5_820_000_000 + 4_410_000_000 + 3_150_000_000 + 2_240_000_000 + 1_760_000_000,
    );
  });

  it('computes the company-to-region funding share', async () => {
    const share = await regionService.getFundingShare('rgn_ssa');
    expect(share).toBeCloseTo(0.3349, 4);
  });

  it('returns null for an unknown region', async () => {
    await expect(regionService.getFundingShare('rgn_ghost')).resolves.toBeNull();
  });
});
