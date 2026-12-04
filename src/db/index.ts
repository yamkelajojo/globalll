import type { Database, Transaction, User, Wallet } from './schema';
import { users } from './seeds/users.seed';
import { wallets } from './seeds/wallets.seed';
import { cards } from './seeds/cards.seed';
import { companies } from './seeds/companies.seed';
import { holdings } from './seeds/holdings.seed';
import { dividendPayouts } from './seeds/dividend-payouts.seed';
import { transactions } from './seeds/transactions.seed';
import { exchangeRates } from './seeds/exchange-rates.seed';
import { media } from './seeds/media.seed';
import { regions } from './seeds/regions.seed';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const seed = (): Database => ({
  users: clone([...users]),
  wallets: clone([...wallets]),
  cards: clone([...cards]),
  companies: clone([...companies]),
  holdings: clone([...holdings]),
  dividendPayouts: clone([...dividendPayouts]),
  transactions: clone([...transactions]),
  exchangeRates: clone([...exchangeRates]),
  media: clone([...media]),
  regions: clone([...regions]),
  sessions: [],
});

let db: Database = seed();

export const getDb = (): Database => db;

export const resetDatabase = (): void => {
  db = seed();
};

export const upsertUser = (user: User): void => {
  const index = db.users.findIndex((candidate) => candidate.id === user.id);
  if (index >= 0) {
    db.users[index] = user;
  } else {
    db.users.push(user);
  }
};

export const upsertWallet = (wallet: Wallet): void => {
  const index = db.wallets.findIndex((candidate) => candidate.id === wallet.id);
  if (index >= 0) {
    db.wallets[index] = wallet;
  } else {
    db.wallets.push(wallet);
  }
};

export const upsertTransactions = (items: readonly Transaction[]): void => {
  const known = new Set(db.transactions.map((txn) => txn.id));
  for (const txn of items) {
    if (!known.has(txn.id)) {
      db.transactions.push(txn);
      known.add(txn.id);
    }
  }
};
