import { getDb } from '@/db';
import type { ExchangeRate, FiatCode, GgpCents } from '@/db/schema';
import { simulateLatency } from '@/lib/utils/sleep';

export const exchangeRateService = {
  async getRates(): Promise<ExchangeRate[]> {
    await simulateLatency(80, 200);
    return getDb().exchangeRates;
  },

  async getRate(quote: FiatCode): Promise<ExchangeRate | null> {
    await simulateLatency(40, 120);
    return getDb().exchangeRates.find((rate) => rate.quote === quote) ?? null;
  },

  async toFiatCents(ggpCents: GgpCents, quote: FiatCode): Promise<GgpCents | null> {
    await simulateLatency(40, 120);
    const rate = getDb().exchangeRates.find((candidate) => candidate.quote === quote);
    if (rate === undefined) {
      return null;
    }
    return Math.round((ggpCents / 100) * rate.rate * 100);
  },

  async fromFiatCents(fiatCents: GgpCents, quote: FiatCode): Promise<GgpCents | null> {
    await simulateLatency(40, 120);
    const rate = getDb().exchangeRates.find((candidate) => candidate.quote === quote);
    if (rate === undefined || rate.rate === 0) {
      return null;
    }
    return Math.round(((fiatCents / 100) / rate.rate) * 100);
  },
};
