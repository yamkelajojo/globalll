import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { walletService } from '../walletService';

describe('walletService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('returns the demo wallet', async () => {
    const wallet = await walletService.getWallet('usr_demo');
    expect(wallet?.balanceGgpCents).toBe(1_245_000);
    expect(wallet?.id).toBe('wlt_demo');
  });

  it('returns null for an unknown user', async () => {
    await expect(walletService.getWallet('usr_ghost')).resolves.toBeNull();
  });

  it('lists the demo cards', async () => {
    const cards = await walletService.getCards('usr_demo');
    expect(cards).toHaveLength(2);
    expect(cards.map((card) => card.last4)).toEqual(['4242', '8712']);
  });

  it('returns an empty array of cards for members without cards', async () => {
    await expect(walletService.getCards('usr_omar')).resolves.toEqual([]);
  });

  it('returns zero totals for members without a wallet', async () => {
    const summary = await walletService.getSummary('usr_ghost');
    expect(summary).toBeNull();
  });

  it('computes totals and pending dividends in the summary', async () => {
    const summary = await walletService.getSummary('usr_demo');
    expect(summary?.balanceGgpCents).toBe(1_245_000);
    expect(summary?.pendingGgpCents).toBeGreaterThan(0);
    expect(summary?.cardCount).toBe(2);
    expect(summary?.holdingsCount).toBe(5);
  });

  it('updates the visible balance via setBalance', async () => {
    const updated = await walletService.setBalance('usr_demo', 900_000);
    expect(updated.balanceGgpCents).toBe(900_000);
    const reread = await walletService.getWallet('usr_demo');
    expect(reread?.balanceGgpCents).toBe(900_000);
  });

  it('rejects a negative balance', async () => {
    await expect(walletService.setBalance('usr_demo', -1)).rejects.toThrow(/balance/i);
  });

  it('drops configured cards when the wallet is closed', async () => {
    await walletService.closeWallet('usr_demo');
    await expect(walletService.getCards('usr_demo')).resolves.toEqual([]);
  });
});
