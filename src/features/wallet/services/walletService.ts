import { getDb } from '@/db';
import type { Card, GgpCents, UserId, Wallet } from '@/db/schema';
import { simulateLatency } from '@/lib/utils/sleep';

export interface WalletSummary {
  walletId: Wallet['id'];
  balanceGgpCents: GgpCents;
  pendingGgpCents: GgpCents;
  totalEarnedGgpCents: GgpCents;
  cardCount: number;
  holdingsCount: number;
  dividendsPendingGgpCents: GgpCents;
}

export const walletService = {
  async getWallet(userId: UserId): Promise<Wallet | null> {
    await simulateLatency();
    return getDb().wallets.find((wallet) => wallet.userId === userId) ?? null;
  },

  async getCards(userId: UserId): Promise<Card[]> {
    await simulateLatency(120, 260);
    return getDb().cards.filter((card) => card.userId === userId);
  },

  async getSummary(userId: UserId): Promise<WalletSummary | null> {
    await simulateLatency(120, 260);
    const db = getDb();
    const wallet = db.wallets.find((candidate) => candidate.userId === userId);
    if (wallet === undefined) {
      return null;
    }
    const holdings = db.holdings.filter((holding) => holding.userId === userId);
    const pendingDividends = db.dividendPayouts.filter(
      (payout) => payout.userId === userId && payout.status === 'pending',
    );

    return {
      walletId: wallet.id,
      balanceGgpCents: wallet.balanceGgpCents,
      pendingGgpCents: pendingDividends.reduce((sum, payout) => sum + payout.amountGgpCents, 0),
      totalEarnedGgpCents: wallet.totalEarnedGgpCents,
      cardCount: db.cards.filter((card) => card.userId === userId).length,
      holdingsCount: holdings.length,
      dividendsPendingGgpCents: wallet.pendingGgpCents,
    };
  },

  async setBalance(userId: UserId, balanceGgpCents: GgpCents): Promise<Wallet> {
    await simulateLatency(80, 160);
    if (!Number.isInteger(balanceGgpCents) || balanceGgpCents < 0) {
      throw new RangeError('Balance must be a non-negative integer number of minor units.');
    }
    const wallet = getDb().wallets.find((candidate) => candidate.userId === userId);
    if (wallet === undefined) {
      throw new Error(`No wallet found for ${userId}.`);
    }
    wallet.balanceGgpCents = balanceGgpCents;
    wallet.updatedAt = new Date().toISOString();
    return wallet;
  },

  async closeWallet(userId: UserId): Promise<void> {
    await simulateLatency(120, 200);
    const db = getDb();
    db.cards = db.cards.filter((card) => card.userId !== userId);
  },
};
