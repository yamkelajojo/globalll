export type UserId = `usr_${string}`;
export type WalletId = `wlt_${string}`;
export type CardId = `crd_${string}`;
export type CompanyId = `cmp_${string}`;
export type HoldingId = `hld_${string}`;
export type DividendId = `dvd_${string}`;
export type TransactionId = `txn_${string}`;
export type SessionId = `ses_${string}`;
export type MediaId = `med_${string}`;
export type RegionId = `rgn_${string}`;

export type GgpCents = number;

export type IsoDate = string;

export type FiatCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'ZAR'
  | 'BRL'
  | 'INR'
  | 'SGD'
  | 'AED'
  | 'NOK'
  | 'PHP';

export type CountryCode = string;

export type KycStatus = 'unverified' | 'pending' | 'verified';
export type UserRole = 'member' | 'premium';

export interface User {
  id: UserId;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  avatarUrl: string | null;
  country: CountryCode;
  locale: string;
  preferredFiat: FiatCode;
  kycStatus: KycStatus;
  role: UserRole;
  createdAt: IsoDate;
}

export interface Wallet {
  id: WalletId;
  userId: UserId;
  balanceGgpCents: GgpCents;
  pendingGgpCents: GgpCents;
  totalEarnedGgpCents: GgpCents;
  openingBalanceGgpCents: GgpCents;
  createdAt: IsoDate;
  updatedAt: IsoDate;
}

export type CardType = 'debit' | 'credit';
export type CardStatus = 'active' | 'frozen' | 'expired';
export type CardTheme = 'graphite' | 'silver' | 'midnight';

export interface Card {
  id: CardId;
  userId: UserId;
  type: CardType;
  brand: 'ggp';
  last4: string;
  holderName: string;
  expiryMonth: number;
  expiryYear: number;
  status: CardStatus;
  theme: CardTheme;
  createdAt: IsoDate;
}

export type CompanySector =
  | 'renewable-energy'
  | 'healthcare'
  | 'education'
  | 'agriculture'
  | 'technology'
  | 'infrastructure'
  | 'finance'
  | 'manufacturing';

export type DividendFrequency = 'monthly' | 'quarterly' | 'annually';
export type CompanyStatus = 'active' | 'exited' | 'pending';

export interface Company {
  id: CompanyId;
  name: string;
  slug: string;
  logoUrl: string;
  sector: CompanySector;
  country: CountryCode;
  description: string;
  foundedYear: number;
  dividendYieldPercent: number;
  dividendFrequency: DividendFrequency;
  status: CompanyStatus;
  totalFundedGgpCents: GgpCents;
  employeeCount: number;
  websiteUrl: string;
}

export interface Holding {
  id: HoldingId;
  userId: UserId;
  companyId: CompanyId;
  units: number;
  avgPurchasePriceGgpCents: GgpCents;
  currentValueGgpCents: GgpCents;
  dividendsEarnedGgpCents: GgpCents;
  acquiredAt: IsoDate;
}

export type DividendStatus = 'paid' | 'pending' | 'failed';

export interface DividendPayout {
  id: DividendId;
  holdingId: HoldingId;
  userId: UserId;
  companyId: CompanyId;
  amountGgpCents: GgpCents;
  periodStart: IsoDate;
  periodEnd: IsoDate;
  paidAt: IsoDate | null;
  status: DividendStatus;
}

export type TransactionType =
  | 'dividend'
  | 'transfer_in'
  | 'transfer_out'
  | 'conversion_in'
  | 'conversion_out'
  | 'topup'
  | 'withdrawal';

export type TransactionStatus = 'completed' | 'pending' | 'failed';

export interface Transaction {
  id: TransactionId;
  userId: UserId;
  walletId: WalletId;
  type: TransactionType;
  status: TransactionStatus;
  amountGgpCents: GgpCents;
  balanceAfterGgpCents: GgpCents;
  counterpartyName: string | null;
  counterpartyUserId: UserId | null;
  companyId: CompanyId | null;
  description: string;
  createdAt: IsoDate;
}

export interface ExchangeRate {
  base: 'GGP';
  quote: FiatCode;
  rate: number;
  updatedAt: IsoDate;
}

export type MediaCategory = 'humanities' | 'finance' | 'global' | 'impact';

export interface MediaContent {
  id: MediaId;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  category: MediaCategory;
  durationSeconds: number;
}

export interface Region {
  id: RegionId;
  name: string;
  code: string;
  membersCount: number;
  companiesFunded: number;
  totalFundedGgpCents: GgpCents;
}

export interface Session {
  id: SessionId;
  userId: UserId;
  token: string;
  expiresAt: IsoDate;
  createdAt: IsoDate;
}

export interface Database {
  users: User[];
  wallets: Wallet[];
  cards: Card[];
  companies: Company[];
  holdings: Holding[];
  dividendPayouts: DividendPayout[];
  transactions: Transaction[];
  exchangeRates: ExchangeRate[];
  media: MediaContent[];
  regions: Region[];
  sessions: Session[];
}
