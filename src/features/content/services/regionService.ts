import { getDb } from '@/db';
import type { GgpCents, Region, RegionId } from '@/db/schema';
import { simulateLatency } from '@/lib/utils/sleep';

export interface ReachTotals {
  membersCount: number;
  companiesFunded: number;
  totalFundedGgpCents: GgpCents;
}

export const regionService = {
  async listRegions(): Promise<Region[]> {
    await simulateLatency(80, 200);
    return [...getDb().regions].sort((a, b) => b.membersCount - a.membersCount);
  },

  async getReachTotals(): Promise<ReachTotals> {
    await simulateLatency(80, 200);
    return getDb().regions.reduce<ReachTotals>(
      (totals, region) => ({
        membersCount: totals.membersCount + region.membersCount,
        companiesFunded: totals.companiesFunded + region.companiesFunded,
        totalFundedGgpCents: totals.totalFundedGgpCents + region.totalFundedGgpCents,
      }),
      { membersCount: 0, companiesFunded: 0, totalFundedGgpCents: 0 },
    );
  },

  async getFundingShare(regionId: RegionId): Promise<number | null> {
    await simulateLatency(40, 120);
    const regions = getDb().regions;
    const region = regions.find((candidate) => candidate.id === regionId);
    if (region === undefined) {
      return null;
    }
    const total = regions.reduce((sum, candidate) => sum + candidate.totalFundedGgpCents, 0);
    return total === 0 ? 0 : region.totalFundedGgpCents / total;
  },
};
