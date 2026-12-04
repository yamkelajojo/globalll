import type { ExchangeRate } from '../schema';
import { deepFreeze } from './freeze';

const updatedAt = '2026-11-30T00:00:00Z';

export const exchangeRates: readonly ExchangeRate[] = deepFreeze([
  { base: 'GGP', quote: 'USD', rate: 0.054, updatedAt },
  { base: 'GGP', quote: 'EUR', rate: 0.05, updatedAt },
  { base: 'GGP', quote: 'GBP', rate: 0.043, updatedAt },
  { base: 'GGP', quote: 'ZAR', rate: 1, updatedAt },
  { base: 'GGP', quote: 'BRL', rate: 0.27, updatedAt },
  { base: 'GGP', quote: 'INR', rate: 4.52, updatedAt },
  { base: 'GGP', quote: 'SGD', rate: 0.073, updatedAt },
  { base: 'GGP', quote: 'AED', rate: 0.199, updatedAt },
  { base: 'GGP', quote: 'NOK', rate: 0.58, updatedAt },
  { base: 'GGP', quote: 'PHP', rate: 3.02, updatedAt },
]);
