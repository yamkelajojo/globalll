import type {
  Card,
  Company,
  DividendPayout,
  Holding,
  Transaction,
  TransactionType,
  User,
  Wallet,
} from './schema';

const BASE_DATE = '2026-06-01T09:00:00Z';

let sequence = 0;

const nextSequence = (): number => {
  sequence += 1;
  return sequence;
};

export const resetFactories = (): void => {
  sequence = 0;
};

export const makeUser = (overrides: Partial<User> = {}): User => {
  const n = nextSequence();
  return {
    id: 'usr_factory',
    email: `member${n}@ggp.app`,
    firstName: 'Test',
    lastName: `Member${n}`,
    displayName: `Test Member${n}`,
    avatarUrl: null,
    country: 'ZA',
    locale: 'en-ZA',
    preferredFiat: 'ZAR',
    kycStatus: 'verified',
    role: 'member',
    createdAt: BASE_DATE,
    ...overrides,
  };
};

export const makeWallet = (overrides: Partial<Wallet> = {}): Wallet => ({
  id: 'wlt_factory',
  userId: 'usr_demo',
  balanceGgpCents: 1_000_000,
  pendingGgpCents: 0,
  totalEarnedGgpCents: 0,
  openingBalanceGgpCents: 1_000_000,
  createdAt: BASE_DATE,
  updatedAt: BASE_DATE,
  ...overrides,
});

export const makeCard = (overrides: Partial<Card> = {}): Card => ({
  id: 'crd_factory',
  userId: 'usr_demo',
  type: 'debit',
  brand: 'ggp',
  last4: '4242',
  holderName: 'Amara Nkosi',
  expiryMonth: 9,
  expiryYear: 2030,
  status: 'active',
  theme: 'graphite',
  createdAt: BASE_DATE,
  ...overrides,
});

export const makeCompany = (overrides: Partial<Company> = {}): Company => ({
  id: 'cmp_factory',
  name: 'Factory Company',
  slug: 'factory-company',
  logoUrl: '/logos/factory.svg',
  sector: 'technology',
  country: 'ZA',
  description: 'A company built by the test factory.',
  foundedYear: 2020,
  dividendYieldPercent: 3.5,
  dividendFrequency: 'quarterly',
  status: 'active',
  totalFundedGgpCents: 1_000_000,
  employeeCount: 50,
  websiteUrl: 'https://example.com/factory',
  ...overrides,
});

export const makeHolding = (overrides: Partial<Holding> = {}): Holding => ({
  id: 'hld_factory',
  userId: 'usr_demo',
  companyId: 'cmp_solaris',
  units: 10,
  avgPurchasePriceGgpCents: 1_000,
  currentValueGgpCents: 10_000,
  dividendsEarnedGgpCents: 500,
  acquiredAt: BASE_DATE,
  ...overrides,
});

export const makeDividend = (overrides: Partial<DividendPayout> = {}): DividendPayout => ({
  id: 'dvd_factory',
  holdingId: 'hld_demo_solaris',
  userId: 'usr_demo',
  companyId: 'cmp_solaris',
  amountGgpCents: 1_000,
  periodStart: '2026-01-01T00:00:00Z',
  periodEnd: '2026-03-31T23:59:59Z',
  paidAt: '2026-04-02T09:00:00Z',
  status: 'paid',
  ...overrides,
});

export const makeTransaction = (overrides: Partial<Transaction> = {}): Transaction => {
  const n = nextSequence();
  return {
    id: `txn_factory_${n}`,
    userId: 'usr_demo',
    walletId: 'wlt_demo',
    type: 'topup' satisfies TransactionType,
    status: 'completed',
    amountGgpCents: 10_000,
    balanceAfterGgpCents: 1_245_000,
    counterpartyName: null,
    counterpartyUserId: null,
    companyId: null,
    description: 'Factory transaction',
    createdAt: BASE_DATE,
    ...overrides,
  };
};
