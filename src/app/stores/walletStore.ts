import { useMemo } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { getDb, upsertTransactions, upsertWallet } from '@/db';
import type {
  Card,
  CardId,
  DividendPayout,
  FiatCode,
  GgpCents,
  Holding,
  Transaction,
  UserId,
  Wallet,
} from '@/db/schema';
import { dividendService, type DividendSource } from '@/features/portfolio/services/dividendService';
import { holdingService } from '@/features/portfolio/services/holdingService';
import { userService } from '@/features/content/services/userService';
import { exchangeRateService } from '@/features/content/services/exchangeRateService';
import { transactionService } from '@/features/wallet/services/transactionService';
import { walletService, type WalletSummary } from '@/features/wallet/services/walletService';
import { isGgpError } from '@/lib/utils/errors';

export type TransactionFilter = 'all' | Transaction['type'];
export type ConvertDirection = 'ggp_to_fiat' | 'fiat_to_ggp';
export type WalletStatus = 'idle' | 'pending' | 'ready' | 'error' | 'mutating';

export interface SendInput {
  recipient: string;
  amountGgpCents: GgpCents;
  note?: string;
}

interface PersistedWalletState {
  wallet: Wallet | null;
  transactions: Transaction[];
}

interface WalletState extends PersistedWalletState {
  cards: Card[];
  holdings: Holding[];
  dividendSources: DividendSource[];
  upcomingDividends: DividendPayout[];
  summary: WalletSummary | null;
  status: WalletStatus;
  error: string | null;
  filter: TransactionFilter;
  page: number;
  pageSize: number;
  balanceVisible: boolean;
  activeCardId: CardId | null;
  lastAction: string | null;
  load: (userId: UserId) => Promise<void>;
  send: (input: SendInput) => Promise<boolean>;
  topUp: (amountGgpCents: GgpCents) => Promise<boolean>;
  convert: (amountGgpCents: GgpCents, toFiat: FiatCode, direction: ConvertDirection) => Promise<boolean>;
  setFilter: (filter: TransactionFilter) => void;
  setPage: (page: number) => void;
  toggleBalance: () => void;
  selectCard: (cardId: CardId) => void;
  clearError: () => void;
}

const STORAGE_KEY = 'ggp.wallet.v1';

const describeError = (error: unknown): string =>
  isGgpError(error) ? error.message : error instanceof Error ? error.message : 'Something went wrong.';

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      wallet: null,
      cards: [],
      transactions: [],
      holdings: [],
      dividendSources: [],
      upcomingDividends: [],
      summary: null,
      status: 'idle',
      error: null,
      filter: 'all',
      page: 1,
      pageSize: 6,
      balanceVisible: true,
      activeCardId: null,
      lastAction: null,

      async load(userId) {
        set({ status: 'pending', error: null });
        const [wallet, cards, transactions, holdings, dividendSources, upcomingDividends, summary] =
          await Promise.all([
            walletService.getWallet(userId),
            walletService.getCards(userId),
            transactionService.listTransactions(userId, { limit: 100 }),
            holdingService.getHoldings(userId),
            dividendService.getDividendSources(userId),
            dividendService.getUpcomingDividends(userId),
            walletService.getSummary(userId),
          ]);

        if (wallet === null) {
          set({ status: 'error', error: 'We could not load this wallet.' });
          return;
        }

        upsertWallet(wallet);
        upsertTransactions(transactions.items);

        set({
          wallet,
          cards,
          transactions: transactions.items,
          holdings,
          dividendSources,
          upcomingDividends,
          summary,
          status: 'ready',
          activeCardId: get().activeCardId ?? cards[0]?.id ?? null,
        });
      },

      async send({ recipient, amountGgpCents, note }) {
        set({ status: 'mutating', error: null });
        try {
          const matches = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.trim());
          const counterparty = matches ? await userService.getUserByEmail(recipient.trim()) : null;
          if (matches && counterparty === null) {
            throw new Error(`No GGP member found for "${recipient.trim()}".`);
          }
          const currentUser = get().wallet?.userId;
          if (currentUser === undefined) {
            throw new Error('Sign in to send GGP.');
          }

          const result = await transactionService.recordTransfer({
            fromUserId: currentUser,
            ...(counterparty !== null ? { toUserId: counterparty.id } : { counterpartyName: recipient.trim() }),
            amountGgpCents,
            ...(note !== undefined ? { note } : {}),
          });

          const wallet = await walletService.getWallet(currentUser);
          set({
            wallet,
            transactions: [result.outbound, ...get().transactions],
            status: 'ready',
            lastAction: `Sent ${(amountGgpCents / 100).toFixed(2)} GGP to ${result.outbound.counterpartyName ?? recipient}.`,
          });
          return true;
        } catch (error) {
          set({ status: 'ready', error: describeError(error) });
          return false;
        }
      },

      async topUp(amountGgpCents) {
        set({ status: 'mutating', error: null });
        try {
          const userId = get().wallet?.userId;
          if (userId === undefined) {
            throw new Error('Sign in to top up.');
          }
          const txn = await transactionService.recordTopup(userId, amountGgpCents);
          const wallet = await walletService.getWallet(userId);
          set({
            wallet,
            transactions: [txn, ...get().transactions],
            status: 'ready',
            lastAction: `Topped up ${(amountGgpCents / 100).toFixed(2)} GGP.`,
          });
          return true;
        } catch (error) {
          set({ status: 'ready', error: describeError(error) });
          return false;
        }
      },

      async convert(amountGgpCents, toFiat, direction) {
        set({ status: 'mutating', error: null });
        try {
          const userId = get().wallet?.userId;
          if (userId === undefined) {
            throw new Error('Sign in to convert.');
          }

          if (direction === 'fiat_to_ggp') {
            const ggpCents = await exchangeRateService.fromFiatCents(amountGgpCents, toFiat);
            if (ggpCents === null) {
              throw new Error(`Conversions to ${toFiat} are not available.`);
            }
            const txn = await transactionService.recordTopup(userId, ggpCents);
            const wallet = await walletService.getWallet(userId);
            set({
              wallet,
              transactions: [txn, ...get().transactions],
              status: 'ready',
              lastAction: `Converted ${(amountGgpCents / 100).toFixed(2)} ${toFiat} into GGP.`,
            });
            return true;
          }

          const { outbound, inbound } = await transactionService.recordConversion(
            userId,
            amountGgpCents,
            toFiat,
          );
          const wallet = await walletService.getWallet(userId);
          set({
            wallet,
            transactions: [inbound, outbound, ...get().transactions],
            status: 'ready',
            lastAction: `Converted GGP into ${toFiat}.`,
          });
          return true;
        } catch (error) {
          set({ status: 'ready', error: describeError(error) });
          return false;
        }
      },

      setFilter(filter) {
        set({ filter, page: 1 });
      },

      setPage(page) {
        set({ page: Math.max(1, page) });
      },

      toggleBalance() {
        set({ balanceVisible: !get().balanceVisible });
      },

      selectCard(cardId) {
        set({ activeCardId: cardId });
      },

      clearError() {
        set({ error: null });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedWalletState => ({
        wallet: state.wallet,
        transactions: state.transactions,
      }),
      onRehydrateStorage: () => (state) => {
        const wallet = state?.wallet;
        if (wallet == null) {
          return;
        }
        upsertWallet(wallet);
        upsertTransactions(state?.transactions ?? []);
        const existing = getDb().wallets.find((candidate) => candidate.id === wallet.id);
        if (existing !== undefined && existing.balanceGgpCents !== wallet.balanceGgpCents) {
          existing.balanceGgpCents = wallet.balanceGgpCents;
        }
      },
    },
  ),
);

export interface UseWalletResult {
  wallet: Wallet | null;
  cards: Card[];
  filteredTransactions: Transaction[];
  visibleTransactions: Transaction[];
  pageCount: number;
  page: number;
  filter: TransactionFilter;
  balanceVisible: boolean;
  activeCard: Card | null;
  status: WalletStatus;
  error: string | null;
  lastAction: string | null;
}

export const useWallet = (): UseWalletResult => {
  const wallet = useWalletStore((state) => state.wallet);
  const cards = useWalletStore((state) => state.cards);
  const transactions = useWalletStore((state) => state.transactions);
  const filter = useWalletStore((state) => state.filter);
  const page = useWalletStore((state) => state.page);
  const pageSize = useWalletStore((state) => state.pageSize);
  const balanceVisible = useWalletStore((state) => state.balanceVisible);
  const activeCardId = useWalletStore((state) => state.activeCardId);
  const status = useWalletStore((state) => state.status);
  const error = useWalletStore((state) => state.error);
  const lastAction = useWalletStore((state) => state.lastAction);

  const filteredTransactions = useMemo(
    () => transactions.filter((txn) => filter === 'all' || txn.type === filter),
    [transactions, filter],
  );

  const pageCount = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));

  const visibleTransactions = useMemo(
    () => filteredTransactions.slice((page - 1) * pageSize, page * pageSize),
    [filteredTransactions, page, pageSize],
  );

  const activeCard = useMemo(
    () => cards.find((card) => card.id === activeCardId) ?? cards[0] ?? null,
    [cards, activeCardId],
  );

  return {
    wallet,
    cards,
    filteredTransactions,
    visibleTransactions,
    pageCount,
    page,
    filter,
    balanceVisible,
    activeCard,
    status,
    error,
    lastAction,
  };
};
