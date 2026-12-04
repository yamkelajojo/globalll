import { getDb } from '@/db';
import type { Company, CompanyId, CompanySector, Holding, UserId } from '@/db/schema';
import { simulateLatency } from '@/lib/utils/sleep';

export interface CompanyFilter {
  sector?: CompanySector;
  country?: string;
  status?: Company['status'];
}

export interface PortfolioEntry {
  company: Company;
  holding: Holding;
}

export const companyService = {
  async listCompanies(filter: CompanyFilter = {}): Promise<Company[]> {
    await simulateLatency();
    return getDb().companies.filter(
      (company) =>
        (filter.sector === undefined || company.sector === filter.sector) &&
        (filter.country === undefined || company.country === filter.country) &&
        (filter.status === undefined || company.status === filter.status),
    );
  },

  async getCompany(id: CompanyId): Promise<Company | null> {
    await simulateLatency(80, 200);
    return getDb().companies.find((company) => company.id === id) ?? null;
  },

  async getCompaniesForUser(userId: UserId): Promise<PortfolioEntry[]> {
    await simulateLatency();
    const db = getDb();
    return db.holdings
      .filter((holding) => holding.userId === userId)
      .flatMap((holding) => {
        const company = db.companies.find((candidate) => candidate.id === holding.companyId);
        return company === undefined ? [] : [{ company, holding }];
      })
      .sort((a, b) => b.holding.currentValueGgpCents - a.holding.currentValueGgpCents);
  },
};
