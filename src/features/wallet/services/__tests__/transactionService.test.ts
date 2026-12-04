import { beforeEach, describe, expect, it } from 'vitest';
import { getDb, resetDatabase } from '@/db';
import {
  InsufficientFundsError,
  InvalidAmountError,
  SelfTransferError,
  UnknownCounterpartyError,
} from '@/lib/utils/errors';
import { transactionService } from '../transactionService';

describe('transactionService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  describe('listTransactions', () => {
    it('returns the newest first with a working cursor', async () => {
      const first = await transactionService.listTransactions('usr_demo', { limit: 5 });
      expect(first.items).toHaveLength(5);
      expect(first.items[0]?.id).toBe('txn_demo_32');
      expect(first.nextCursor).not.toBeNull();

      const second = await transactionService.listTransactions('usr_demo', {
        limit: 5,
        cursor: first.nextCursor ?? undefined,
      });
      expect(second.items[0]?.id).toBe('txn_demo_27');
      expect(second.items.map((t) => t.id)).not.toContain(first.items[0]?.id);
    });

    it('returns null cursor on the final page', async () => {
      const page = await transactionService.listTransactions('usr_demo', { limit: 100 });
      expect(page.nextCursor).toBeNull();
      expect(page.items).toHaveLength(32);
    });

    it('filters by transaction type', async () => {
      const page = await transactionService.listTransactions('usr_demo', { type: 'dividend', limit: 100 });
      expect(page.items.length).toBe(11);
      expect(page.items.every((t) => t.type === 'dividend')).toBe(true);
    });

    it('returns an empty page for a member with no transactions', async () => {
      const page = await transactionService.listTransactions('usr_priya');
      expect(page.items).toEqual([]);
      expect(page.nextCursor).toBeNull();
    });

    it('caps the page size', async () => {
      const page = await transactionService.listTransactions('usr_demo', { limit: 500 });
      expect(page.items).toHaveLength(32);
    });
  });

  describe('recordTransfer', () => {
    it('moves funds between members and chains both ledgers', async () => {
      const before = getDb();
      const senderBefore = before.wallets.find((w) => w.userId === 'usr_demo');
      const recipientBefore = before.wallets.find((w) => w.userId === 'usr_lucas');
      const senderBalance = senderBefore?.balanceGgpCents ?? 0;
      const recipientBalance = recipientBefore?.balanceGgpCents ?? 0;

      const result = await transactionService.recordTransfer({
        fromUserId: 'usr_demo',
        toUserId: 'usr_lucas',
        amountGgpCents: 50_000,
        note: 'For the clinic roof',
      });

      expect(result.outbound.amountGgpCents).toBe(-50_000);
      expect(result.outbound.balanceAfterGgpCents).toBe(senderBalance - 50_000);
      expect(result.outbound.type).toBe('transfer_out');
      expect(result.outbound.description).toBe('For the clinic roof');
      expect(result.inbound.type).toBe('transfer_in');
      expect(result.inbound.balanceAfterGgpCents).toBe(recipientBalance + 50_000);
      expect(result.inbound.counterpartyUserId).toBe('usr_demo');

      const after = getDb();
      expect(after.transactions.length).toBe(46);
      expect(after.wallets.find((w) => w.userId === 'usr_lucas')?.balanceGgpCents).toBe(
        recipientBalance + 50_000,
      );
    });

    it('accepts a free-text counterparty outside GGP', async () => {
      const result = await transactionService.recordTransfer({
        fromUserId: 'usr_demo',
        counterpartyName: 'Nia Mensah',
        amountGgpCents: 10_000,
      });
      expect(result.outbound.counterpartyName).toBe('Nia Mensah');
      expect(result.inbound.userId).toBe('usr_demo');
    });

    it('rejects an over-balance transfer', async () => {
      await expect(
        transactionService.recordTransfer({
          fromUserId: 'usr_demo',
          toUserId: 'usr_lucas',
          amountGgpCents: 9_999_999,
        }),
      ).rejects.toBeInstanceOf(InsufficientFundsError);
    });

    it('rejects a self transfer', async () => {
      await expect(
        transactionService.recordTransfer({
          fromUserId: 'usr_demo',
          toUserId: 'usr_demo',
          amountGgpCents: 100,
        }),
      ).rejects.toBeInstanceOf(SelfTransferError);
    });

    it('rejects an unknown counterparty user id', async () => {
      await expect(
        transactionService.recordTransfer({
          fromUserId: 'usr_demo',
          toUserId: 'usr_ghost',
          amountGgpCents: 100,
        }),
      ).rejects.toBeInstanceOf(UnknownCounterpartyError);
    });

    it('rejects non-positive and fractional amounts', async () => {
      await expect(
        transactionService.recordTransfer({ fromUserId: 'usr_demo', toUserId: 'usr_lucas', amountGgpCents: 0 }),
      ).rejects.toBeInstanceOf(InvalidAmountError);
      await expect(
        transactionService.recordTransfer({ fromUserId: 'usr_demo', toUserId: 'usr_lucas', amountGgpCents: -50 }),
      ).rejects.toBeInstanceOf(InvalidAmountError);
      await expect(
        transactionService.recordTransfer({ fromUserId: 'usr_demo', toUserId: 'usr_lucas', amountGgpCents: 10.5 }),
      ).rejects.toBeInstanceOf(InvalidAmountError);
    });

    it('rejects a member without a wallet', async () => {
      await expect(
        transactionService.recordTransfer({ fromUserId: 'usr_ghost', toUserId: 'usr_lucas', amountGgpCents: 10 }),
      ).rejects.toThrow();
    });
  });

  describe('recordTopup', () => {
    it('credits the wallet and writes a topup transaction', async () => {
      const txn = await transactionService.recordTopup('usr_demo', 200_000);
      expect(txn.type).toBe('topup');
      expect(txn.amountGgpCents).toBe(200_000);
      expect(txn.balanceAfterGgpCents).toBe(1_445_000);
      expect(getDb().wallets.find((w) => w.userId === 'usr_demo')?.balanceGgpCents).toBe(1_445_000);
    });

    it('rejects invalid top-up amounts', async () => {
      await expect(transactionService.recordTopup('usr_demo', 0)).rejects.toBeInstanceOf(InvalidAmountError);
    });
  });

  describe('recordConversion', () => {
    it('writes an outbound and inbound pair and applies the spread', async () => {
      const result = await transactionService.recordConversion('usr_demo', 100_000, 'ZAR');
      expect(result.outbound.type).toBe('conversion_out');
      expect(result.outbound.amountGgpCents).toBe(-100_000);
      expect(result.inbound.type).toBe('conversion_in');
      expect(result.inbound.amountGgpCents).toBe(97_500);
      expect(result.inbound.amountGgpCents).toBeLessThan(100_000);
      expect(result.outbound.balanceAfterGgpCents).toBe(1_145_000);
      expect(result.inbound.balanceAfterGgpCents).toBe(1_242_500);
    });

    it('rejects a conversion above the balance', async () => {
      await expect(transactionService.recordConversion('usr_demo', 99_000_000, 'USD')).rejects.toBeInstanceOf(
        InsufficientFundsError,
      );
    });

    it('rejects an unknown quote currency', async () => {
      await expect(
        transactionService.recordConversion('usr_demo', 1_000, 'JPY' as unknown as 'USD'),
      ).rejects.toBeInstanceOf(InvalidAmountError);
    });
  });
});
