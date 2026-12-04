import { beforeEach, describe, expect, it } from 'vitest';
import { getDb, resetDatabase } from '../index';
import { demoCredentials } from '../seeds/credentials';
import type { TransactionType } from '../schema';

const ALL_TRANSACTION_TYPES: readonly TransactionType[] = [
  'dividend',
  'transfer_in',
  'transfer_out',
  'conversion_in',
  'conversion_out',
  'topup',
  'withdrawal',
];

describe('Seed data integrity & resetDatabase', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('seeds exactly the specified collection counts', () => {
    const db = getDb();
    expect(db.users).toHaveLength(6);
    expect(db.companies).toHaveLength(10);
    expect(db.exchangeRates).toHaveLength(10);
    expect(db.media).toHaveLength(3);
    expect(db.regions).toHaveLength(5);
    expect(db.sessions).toHaveLength(0);
  });

  it('has unique IDs across every collection', () => {
    const db = getDb();
    const assertUnique = <T extends { id: string }>(items: readonly T[]): void => {
      const ids = items.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    };

    assertUnique(db.users);
    assertUnique(db.wallets);
    assertUnique(db.cards);
    assertUnique(db.companies);
    assertUnique(db.holdings);
    assertUnique(db.dividendPayouts);
    assertUnique(db.transactions);
    assertUnique(db.media);
    assertUnique(db.regions);
  });

  it('maintains foreign-key integrity with zero orphans', () => {
    const db = getDb();
    const userIds = new Set(db.users.map((u) => u.id));
    const walletIds = new Set(db.wallets.map((w) => w.id));
    const companyIds = new Set(db.companies.map((c) => c.id));
    const holdingIds = new Set(db.holdings.map((h) => h.id));

    for (const wallet of db.wallets) {
      expect(userIds.has(wallet.userId)).toBe(true);
    }

    for (const card of db.cards) {
      expect(userIds.has(card.userId)).toBe(true);
    }

    for (const holding of db.holdings) {
      expect(userIds.has(holding.userId)).toBe(true);
      expect(companyIds.has(holding.companyId)).toBe(true);
    }

    for (const payout of db.dividendPayouts) {
      expect(holdingIds.has(payout.holdingId)).toBe(true);
      expect(userIds.has(payout.userId)).toBe(true);
      expect(companyIds.has(payout.companyId)).toBe(true);
    }

    for (const txn of db.transactions) {
      expect(userIds.has(txn.userId)).toBe(true);
      expect(walletIds.has(txn.walletId)).toBe(true);
      if (txn.counterpartyUserId !== null) {
        expect(userIds.has(txn.counterpartyUserId)).toBe(true);
      }
      if (txn.companyId !== null) {
        expect(companyIds.has(txn.companyId)).toBe(true);
      }
    }
  });

  it('uses integer minor units (cents) everywhere for money', () => {
    const db = getDb();
    for (const w of db.wallets) {
      expect(Number.isInteger(w.balanceGgpCents)).toBe(true);
      expect(Number.isInteger(w.pendingGgpCents)).toBe(true);
      expect(Number.isInteger(w.totalEarnedGgpCents)).toBe(true);
      expect(Number.isInteger(w.openingBalanceGgpCents)).toBe(true);
    }
    for (const h of db.holdings) {
      expect(Number.isInteger(h.avgPurchasePriceGgpCents)).toBe(true);
      expect(Number.isInteger(h.currentValueGgpCents)).toBe(true);
      expect(Number.isInteger(h.dividendsEarnedGgpCents)).toBe(true);
    }
    for (const t of db.transactions) {
      expect(Number.isInteger(t.amountGgpCents)).toBe(true);
      expect(Number.isInteger(t.balanceAfterGgpCents)).toBe(true);
    }
    for (const d of db.dividendPayouts) {
      expect(Number.isInteger(d.amountGgpCents)).toBe(true);
    }
  });

  it('maintains balance invariant and full transaction chain for every wallet', () => {
    const db = getDb();
    for (const wallet of db.wallets) {
      const txnsDesc = db.transactions
        .filter((t) => t.walletId === wallet.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      if (txnsDesc.length > 0) {
        const latest = txnsDesc[0]!;
        expect(wallet.balanceGgpCents).toBe(latest.balanceAfterGgpCents);

        const txnsAsc = [...txnsDesc].reverse();
        let running = wallet.openingBalanceGgpCents;
        for (const txn of txnsAsc) {
          if (txn.status === 'completed') {
            running += txn.amountGgpCents;
          }
          expect(txn.balanceAfterGgpCents).toBe(running);
        }
        expect(running).toBe(wallet.balanceGgpCents);
      }
    }
  });

  it('satisfies rich primary demo user (usr_demo) specifications', () => {
    const db = getDb();
    const demoWallet = db.wallets.find((w) => w.userId === 'usr_demo');
    expect(demoWallet).toBeDefined();
    expect(demoWallet?.balanceGgpCents).toBe(1_245_000);
    expect(demoWallet?.totalEarnedGgpCents).toBe(3_820_000);
    expect(demoWallet?.openingBalanceGgpCents).toBe(500_000);

    const demoCards = db.cards.filter((c) => c.userId === 'usr_demo');
    expect(demoCards).toHaveLength(2);
    expect(demoCards.some((c) => c.type === 'debit' && c.status === 'active' && c.last4 === '4242')).toBe(
      true,
    );
    expect(demoCards.some((c) => c.type === 'credit' && c.status === 'frozen' && c.last4 === '8712')).toBe(
      true,
    );

    const demoHoldings = db.holdings.filter((h) => h.userId === 'usr_demo');
    expect(demoHoldings).toHaveLength(5);

    const demoPayouts = db.dividendPayouts.filter((d) => d.userId === 'usr_demo');
    expect(demoPayouts.length).toBeGreaterThanOrEqual(12);
    expect(demoPayouts.length).toBeLessThanOrEqual(18);
    expect(demoPayouts.some((d) => d.status === 'pending')).toBe(true);

    const demoTxns = db.transactions.filter((t) => t.userId === 'usr_demo');
    expect(demoTxns.length).toBeGreaterThanOrEqual(28);

    for (const type of ALL_TRANSACTION_TYPES) {
      const count = demoTxns.filter((t) => t.type === type).length;
      expect(count).toBeGreaterThanOrEqual(2);
    }
  });

  it('covers every seeded user email in demoCredentials', () => {
    const db = getDb();
    for (const user of db.users) {
      expect(demoCredentials[user.email]).toBeDefined();
    }
  });

  it('resetDatabase restores every collection to exact seed state after mutations', () => {
    const db = getDb();
    const initialUserCount = db.users.length;
    const initialTxnCount = db.transactions.length;

    db.users.push({
      id: 'usr_temp',
      email: 'temp@ggp.app',
      firstName: 'Temp',
      lastName: 'User',
      displayName: 'Temp User',
      avatarUrl: null,
      country: 'ZA',
      locale: 'en-ZA',
      preferredFiat: 'ZAR',
      kycStatus: 'unverified',
      role: 'member',
      createdAt: '2026-01-01T00:00:00Z',
    });
    db.transactions.pop();

    expect(getDb().users).toHaveLength(initialUserCount + 1);
    expect(getDb().transactions).toHaveLength(initialTxnCount - 1);

    resetDatabase();

    expect(getDb().users).toHaveLength(initialUserCount);
    expect(getDb().transactions).toHaveLength(initialTxnCount);
  });
});
