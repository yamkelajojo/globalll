import { getDb } from '@/db';
import type { Company, CompanyId, DividendPayout, DividendStatus, GgpCents, UserId } from '@/db/schema';
import { simulateLatency } from '@/lib/utils/sleep';

export interface DividendFilter {
  status?: DividendStatus;
  companyId?: CompanyId;
}

export interface DividendSource {
  company: Company;
  totalGgpCents: GgpCents;
  payoutCount: number;
  lastPaidAt: string | null;
}

const byPeriodEndDesc = (a: DividendPayout, b: DividendPayout): number =>
  b.periodEnd.localeCompare(a.periodEnd);

export const dividendService = {
  async getDividends(userId: UserId, filter: DividendFilter = {}): Promise<DividendPayout[]> {
    await simulateLatency();
    return getDb()
      .dividendPayouts.filter(
        (payout) =>
          payout.userId === userId &&
          (filter.status === undefined || payout.status === filter.status) &&
          (filter.companyId === undefined || payout.companyId === filter.companyId),
      )
      .sort(byPeriodEndDesc);
  },

  async getUpcomingDividends(userId: UserId): Promise<DividendPayout[]> {
    await simulateLatency(100, 220);
    return (await dividendService.getDividends(userId, { status: 'pending' })).sort((a, b) =>
      a.periodEnd.localeCompare(b.periodEnd),
    );
  },

  async getTotalDividendsPaid(userId: UserId): Promise<GgpCents> {
    await simulateLatency(80, 200);
    return getDb()
      .dividendPayouts.filter((payout) => payout.userId === userId && payout.status === 'paid')
      .reduce((sum, payout) => sum + payout.amountGgpCents, 0);
  },

  async getDividendSources(userId: UserId): Promise<DividendSource[]> {
    await simulateLatency();
    const db = getDb();
    const grouped = new Map<CompanyId, DividendSource>();

    for (const payout of db.dividendPayouts.filter((candidate) => candidate.userId === userId)) {
      const company = db.companies.find((candidate) => candidate.id === payout.companyId);
      if (company === undefined) {
        continue;
      }
      const existing = grouped.get(company.id);
      if (existing === undefined) {
        grouped.set(company.id, {
          company,
          totalGgpCents: payout.amountGgpCents,
          payoutCount: 1,
          lastPaidAt: payout.paidAt,
        });
        continue;
      }
      existing.totalGgpCents += payout.amountGgpCents;
      existing.payoutCount += 1;
      if (payout.paidAt !== null && (existing.lastPaidAt === null || payout.paidAt > existing.lastPaidAt)) {
        existing.lastPaidAt = payout.paidAt;
      }
    }

    return [...grouped.values()].sort((a, b) => b.totalGgpCents - a.totalGgpCents);
  },
};
