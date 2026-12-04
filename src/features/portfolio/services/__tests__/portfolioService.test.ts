import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { companyService } from '../companyService';
import { holdingService } from '../holdingService';
import { dividendService } from '../dividendService';

describe('companyService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('lists all ten seeded companies', async () => {
    const companies = await companyService.listCompanies();
    expect(companies).toHaveLength(10);
  });

  it('filters by sector, country and status', async () => {
    const infra = await companyService.listCompanies({ sector: 'infrastructure' });
    expect(infra.map((c) => c.id)).toEqual(['cmp_clearpath', 'cmp_kalahari']);

    const indian = await companyService.listCompanies({ country: 'IN' });
    expect(indian.map((c) => c.id)).toEqual(['cmp_bluebridge', 'cmp_sundara']);

    const exited = await companyService.listCompanies({ status: 'exited' });
    expect(exited).toEqual([]);
  });

  it('gets a company by id and returns null when unknown', async () => {
    const company = await companyService.getCompany('cmp_solaris');
    expect(company?.name).toBe('Solaris Renewables');
    await expect(companyService.getCompany('cmp_ghost')).resolves.toBeNull();
  });

  it('joins a member portfolio with companies', async () => {
    const portfolio = await companyService.getCompaniesForUser('usr_demo');
    expect(portfolio).toHaveLength(5);
    expect(portfolio[0]?.holding.userId).toBe('usr_demo');
    expect(portfolio.map((entry) => entry.company.id)).toContain('cmp_nordwind');
  });
});

describe('holdingService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('lists holdings for the demo member', async () => {
    const holdings = await holdingService.getHoldings('usr_demo');
    expect(holdings).toHaveLength(5);
  });

  it('returns an empty list for a member with none', async () => {
    await expect(holdingService.getHoldings('usr_priya')).resolves.toEqual([]);
  });

  it('sums the portfolio value', async () => {
    const value = await holdingService.getPortfolioValue('usr_demo');
    expect(value).toBe(168_000 + 92_400 + 121_600 + 178_900 + 53_100);
  });

  it('returns zero for a member without holdings', async () => {
    await expect(holdingService.getPortfolioValue('usr_priya')).resolves.toBe(0);
  });

  it('derives a deterministic series ending at the current portfolio value', async () => {
    const series = await holdingService.getPortfolioSeries('usr_demo', 90);
    expect(series.length).toBeGreaterThan(10);
    expect(series.at(-1)?.value).toBe(614_000);
    expect(series[0]?.value).toBeLessThan(series.at(-1)?.value ?? 0);
    expect(series.every((point) => point.value >= 0)).toBe(true);
  });

  it('returns an empty series for a member without holdings', async () => {
    await expect(holdingService.getPortfolioSeries('usr_priya', 30)).resolves.toEqual([]);
  });
});

describe('dividendService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('lists every payout newest first', async () => {
    const payouts = await dividendService.getDividends('usr_demo');
    expect(payouts).toHaveLength(16);
    expect(payouts[0]?.status).toBe('pending');
  });

  it('filters by status and company', async () => {
    const pending = await dividendService.getDividends('usr_demo', { status: 'pending' });
    expect(pending).toHaveLength(1);

    const solaris = await dividendService.getDividends('usr_demo', { companyId: 'cmp_solaris' });
    expect(solaris).toHaveLength(3);
  });

  it('lists only pending payouts as upcoming', async () => {
    const upcoming = await dividendService.getUpcomingDividends('usr_demo');
    expect(upcoming.every((payout) => payout.status === 'pending')).toBe(true);
    expect(upcoming.length).toBe(1);
  });

  it('sums lifetime dividends', async () => {
    const total = await dividendService.getTotalDividendsPaid('usr_demo');
    expect(total).toBe(
      [2_000, 2_800, 1_600, 3_900, 1_900, 2_450, 1_950, 2_300, 1_800, 4_200, 1_700, 1_850, 2_150, 2_250, 3_450].reduce(
        (sum, value) => sum + value,
        0,
      ),
    );
  });

  it('groups dividends by company for the sources list', async () => {
    const sources = await dividendService.getDividendSources('usr_demo');
    expect(sources).toHaveLength(5);
    const solaris = sources.find((source) => source.company.id === 'cmp_solaris');
    expect(solaris?.totalGgpCents).toBe(2_450 + 4_200 + 2_250);
    expect(solaris?.payoutCount).toBe(3);
  });
});
