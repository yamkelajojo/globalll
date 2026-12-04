import { getDb } from '@/db';
import type {
  CompanyId,
  FiatCode,
  GgpCents,
  Transaction,
  TransactionId,
  TransactionType,
  UserId,
  Wallet,
} from '@/db/schema';
import {
  InsufficientFundsError,
  InvalidAmountError,
  SelfTransferError,
  UnknownCounterpartyError,
} from '@/lib/utils/errors';
import { createId } from '@/lib/utils/ids';
import { simulateLatency } from '@/lib/utils/sleep';

export interface ListTransactionsOptions {
  type?: TransactionType;
  cursor?: string;
  limit?: number;
}

export interface TransactionPage {
  items: Transaction[];
  nextCursor: string | null;
}

export interface TransferInput {
  fromUserId: UserId;
  toUserId?: UserId;
  counterpartyName?: string;
  amountGgpCents: GgpCents;
  note?: string;
}

export interface TransferResult {
  outbound: Transaction;
  inbound: Transaction;
}

export interface ConversionResult {
  outbound: Transaction;
  inbound: Transaction;
}

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const CONVERSION_SPREAD = 0.975;

const assertPositiveAmount = (amountGgpCents: GgpCents): void => {
  if (!Number.isInteger(amountGgpCents) || amountGgpCents <= 0) {
    throw new InvalidAmountError(amountGgpCents);
  }
};

const findWallet = (userId: UserId): Wallet => {
  const wallet = getDb().wallets.find((candidate) => candidate.userId === userId);
  if (wallet === undefined) {
    throw new Error(`No wallet found for ${userId}.`);
  }
  return wallet;
};

interface AppendInput {
  userId: UserId;
  wallet: Wallet;
  type: TransactionType;
  amountGgpCents: GgpCents;
  counterpartyName: string | null;
  counterpartyUserId: UserId | null;
  companyId: CompanyId | null;
  description: string;
  createdAt?: string;
}

const appendTransaction = (input: AppendInput): Transaction => {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const balanceAfter = input.wallet.balanceGgpCents + input.amountGgpCents;
  const transaction: Transaction = {
    id: createId('txn', 14) as TransactionId,
    userId: input.userId,
    walletId: input.wallet.id,
    type: input.type,
    status: 'completed',
    amountGgpCents: input.amountGgpCents,
    balanceAfterGgpCents: balanceAfter,
    counterpartyName: input.counterpartyName,
    counterpartyUserId: input.counterpartyUserId,
    companyId: input.companyId,
    description: input.description,
    createdAt,
  };
  input.wallet.balanceGgpCents = balanceAfter;
  input.wallet.updatedAt = createdAt;
  getDb().transactions.push(transaction);
  return transaction;
};

const sortDescending = (items: Transaction[]): Transaction[] =>
  [...items].sort((a, b) => {
    const byDate = b.createdAt.localeCompare(a.createdAt);
    return byDate !== 0 ? byDate : b.id.localeCompare(a.id);
  });

export const transactionService = {
  async listTransactions(userId: UserId, options: ListTransactionsOptions = {}): Promise<TransactionPage> {
    await simulateLatency(120, 260);
    const limit = Math.min(Math.max(options.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const all = sortDescending(getDb().transactions.filter((txn) => txn.userId === userId)).filter(
      (txn) => options.type === undefined || txn.type === options.type,
    );

    const startIndex =
      options.cursor === undefined ? 0 : all.findIndex((txn) => txn.id === options.cursor) + 1;
    const start = startIndex < 0 ? all.length : startIndex;
    const items = all.slice(start, start + limit);
    const hasMore = start + limit < all.length;

    return { items, nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null };
  },

  async getTransaction(id: TransactionId): Promise<Transaction | null> {
    await simulateLatency(40, 100);
    return getDb().transactions.find((txn) => txn.id === id) ?? null;
  },

  async recordTransfer(input: TransferInput): Promise<TransferResult> {
    await simulateLatency();
    assertPositiveAmount(input.amountGgpCents);

    const db = getDb();
    const senderWallet = findWallet(input.fromUserId);

    if (input.toUserId !== undefined && input.toUserId === input.fromUserId) {
      throw new SelfTransferError(input.fromUserId);
    }

    if (senderWallet.balanceGgpCents < input.amountGgpCents) {
      throw new InsufficientFundsError(senderWallet.balanceGgpCents, input.amountGgpCents);
    }

    const recipient =
      input.toUserId === undefined
        ? undefined
        : db.users.find((candidate) => candidate.id === input.toUserId);

    if (input.toUserId !== undefined && recipient === undefined) {
      throw new UnknownCounterpartyError(input.toUserId);
    }

    const sender = db.users.find((candidate) => candidate.id === input.fromUserId);
    const note = input.note?.trim();
    const label =
      recipient?.displayName ?? input.counterpartyName?.trim() ?? 'External recipient';

    const outbound = appendTransaction({
      userId: input.fromUserId,
      wallet: senderWallet,
      type: 'transfer_out',
      amountGgpCents: -input.amountGgpCents,
      counterpartyName: label,
      counterpartyUserId: recipient?.id ?? null,
      companyId: null,
      description: note !== undefined && note.length > 0 ? note : `Transfer to ${label}`,
    });

    if (recipient === undefined) {
      return { outbound, inbound: outbound };
    }

    const recipientWallet = findWallet(recipient.id);
    const inbound = appendTransaction({
      userId: recipient.id,
      wallet: recipientWallet,
      type: 'transfer_in',
      amountGgpCents: input.amountGgpCents,
      counterpartyName: sender?.displayName ?? 'GGP member',
      counterpartyUserId: sender?.id ?? null,
      companyId: null,
      description: note !== undefined && note.length > 0 ? note : `Transfer from ${sender?.displayName ?? 'a member'}`,
      createdAt: outbound.createdAt,
    });

    return { outbound, inbound };
  },

  async recordTopup(userId: UserId, amountGgpCents: GgpCents): Promise<Transaction> {
    await simulateLatency();
    assertPositiveAmount(amountGgpCents);
    const wallet = findWallet(userId);
    return appendTransaction({
      userId,
      wallet,
      type: 'topup',
      amountGgpCents,
      counterpartyName: null,
      counterpartyUserId: null,
      companyId: null,
      description: 'Top-up from linked bank account',
    });
  },

  async recordConversion(
    userId: UserId,
    amountGgpCents: GgpCents,
    toFiat: FiatCode,
  ): Promise<ConversionResult> {
    await simulateLatency();
    assertPositiveAmount(amountGgpCents);

    const rate = getDb().exchangeRates.find((candidate) => candidate.quote === toFiat);
    if (rate === undefined) {
      throw new InvalidAmountError(amountGgpCents);
    }

    const wallet = findWallet(userId);
    if (wallet.balanceGgpCents < amountGgpCents) {
      throw new InsufficientFundsError(wallet.balanceGgpCents, amountGgpCents);
    }

    const returnedGgpCents = Math.round(amountGgpCents * CONVERSION_SPREAD);
    const fiatValue = (amountGgpCents / 100) * rate.rate;

    const outbound = appendTransaction({
      userId,
      wallet,
      type: 'conversion_out',
      amountGgpCents: -amountGgpCents,
      counterpartyName: null,
      counterpartyUserId: null,
      companyId: null,
      description: `Convert GGP to ${toFiat} at ${rate.rate.toFixed(3)}`,
    });

    const inbound = appendTransaction({
      userId,
      wallet,
      type: 'conversion_in',
      amountGgpCents: returnedGgpCents,
      counterpartyName: null,
      counterpartyUserId: null,
      companyId: null,
      description: `Convert ${toFiat} to GGP (${fiatValue.toFixed(2)} ${toFiat} settled)`,
    });

    return { outbound, inbound };
  },

  async recordWithdrawal(userId: UserId, amountGgpCents: GgpCents): Promise<Transaction> {
    await simulateLatency();
    assertPositiveAmount(amountGgpCents);
    const wallet = findWallet(userId);
    if (wallet.balanceGgpCents < amountGgpCents) {
      throw new InsufficientFundsError(wallet.balanceGgpCents, amountGgpCents);
    }
    return appendTransaction({
      userId,
      wallet,
      type: 'withdrawal',
      amountGgpCents: -amountGgpCents,
      counterpartyName: null,
      counterpartyUserId: null,
      companyId: null,
      description: 'Withdrawal to linked bank account',
    });
  },
};

export { CONVERSION_SPREAD };
