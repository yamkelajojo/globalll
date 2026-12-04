import { getDb } from '@/db';
import type { GgpCents, Holding, IsoDate, UserId } from '@/db/schema';
import { simulateLatency } from '@/lib/utils/sleep';

export type PortfolioRangeDays = 30 | 90 | 365;

export interface PortfolioPoint {
  date: IsoDate;
  value: GgpCents;
}

const POINT_COUNT = 24;
const VOLATILITY = 0.012;
const SEED_DATE = new Date('2026-12-01T00:00:00Z');

const growthCurve = (fraction: number): number => 0.78 + 0.22 * Math.pow(fraction, 0.65);

const noiseAt = (index: number): number => {
  const wave = Math.sin(index * 1.7) * 0.55 + Math.sin(index * 0.6 + 1.1) * 0.45;
  return 1 + wave * VOLATILITY;
};

export const holdingService = {
  async getHoldings(userId: UserId): Promise<Holding[]> {
    await simulateLatency();
    return getDb().holdings.filter((holding) => holding.userId === userId);
  },

  async getPortfolioValue(userId: UserId): Promise<GgpCents> {
    await simulateLatency(80, 200);
    return getDb()
      .holdings.filter((holding) => holding.userId === userId)
      .reduce((sum, holding) => sum + holding.currentValueGgpCents, 0);
  },

  async getPortfolioSeries(userId: UserId, rangeDays: PortfolioRangeDays): Promise<PortfolioPoint[]> {
    await simulateLatency(120, 260);
    const holdings = getDb().holdings.filter((holding) => holding.userId === userId);
    if (holdings.length === 0) {
      return [];
    }

    const currentValue = holdings.reduce((sum, holding) => sum + holding.currentValueGgpCents, 0);
    const stepMs = (rangeDays * 86_400_000) / (POINT_COUNT - 1);

    return Array.from({ length: POINT_COUNT }, (_, index) => {
      const fraction = index / (POINT_COUNT - 1);
      const date = new Date(SEED_DATE.getTime() - (POINT_COUNT - 1 - index) * stepMs);
      const isLast = index === POINT_COUNT - 1;
      return {
        date: date.toISOString(),
        value: isLast
          ? currentValue
          : Math.round(currentValue * growthCurve(fraction) * noiseAt(index)),
      };
    });
  },
};
