import { ArrowsLeftRight, ArrowUpRight, CloudArrowDown, Plus, Wallet as WalletIcon } from '@/components/ui/icons';
import { useCallback, useEffect, useState } from 'react';
import { useAuthStore } from '@/app/stores/authStore';
import { useWallet, useWalletStore } from '@/app/stores/walletStore';
import { Button } from '@/components/ui/button';
import { SkeletonPulse } from '@/motion/SkeletonPulse';
import { EnterTransition } from '@/motion/EnterTransition';
import { FocusLift } from '@/motion/FocusLift';
import { PressableScale } from '@/motion/PressableScale';
import { scale } from '@/design/motion';
import { Alert, EmptyState } from '@/components/ui/feedback';
import { SheetSpring } from '@/motion/SheetSpring';
import { exchangeRateService } from '@/features/content/services/exchangeRateService';
import { holdingService, type PortfolioPoint, type PortfolioRangeDays } from '@/features/portfolio/services/holdingService';
import { formatFiat } from '@/lib/utils/money';
import { BalanceCard } from './components/BalanceCard';
import { CardDisplay } from './components/CardDisplay';
import { DividendSources } from './components/DividendSources';
import { PortfolioChart } from './components/PortfolioChart';
import { TransactionList } from './components/TransactionList';
import { ConvertSheet, SendSheet, TopUpSheet } from './components/WalletActions';

type ActiveSheet = 'send' | 'receive' | 'convert' | 'topup' | null;

const ACTIONS = [
  { key: 'send', label: 'Send', icon: ArrowUpRight },
  { key: 'receive', label: 'Receive', icon: CloudArrowDown },
  { key: 'convert', label: 'Convert', icon: ArrowsLeftRight },
  { key: 'topup', label: 'Top up', icon: Plus },
] as const;

export const WalletPage = () => {
  const user = useAuthStore((state) => state.user);
  const userId = user?.id ?? null;
  const load = useWalletStore((state) => state.load);
  const setFilter = useWalletStore((state) => state.setFilter);
  const setPage = useWalletStore((state) => state.setPage);
  const toggleBalance = useWalletStore((state) => state.toggleBalance);
  const selectCard = useWalletStore((state) => state.selectCard);
  const dividendSources = useWalletStore((state) => state.dividendSources);
  const upcomingDividends = useWalletStore((state) => state.upcomingDividends);
  const error = useWalletStore((state) => state.error);
  const lastAction = useWalletStore((state) => state.lastAction);
  const clearError = useWalletStore((state) => state.clearError);
  const {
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
  } = useWallet();

  const [sheet, setSheet] = useState<ActiveSheet>(null);
  const [fiatLabel, setFiatLabel] = useState('');
  const [range, setRange] = useState<PortfolioRangeDays>(90);
  const [series, setSeries] = useState<PortfolioPoint[]>([]);

  useEffect(() => {
    if (userId !== null) {
      void load(userId);
    }
  }, [load, userId]);

  useEffect(() => {
    if (wallet === null || user === null) {
      return;
    }
    let active = true;
    void exchangeRateService.toFiatCents(wallet.balanceGgpCents, user.preferredFiat).then((cents) => {
      if (active && cents !== null) {
        setFiatLabel(formatFiat(cents, user.preferredFiat, user.locale));
      }
    });
    return () => {
      active = false;
    };
  }, [user, wallet]);

  useEffect(() => {
    if (userId === null) {
      return;
    }
    let active = true;
    void holdingService.getPortfolioSeries(userId, range).then((points) => {
      if (active) {
        setSeries(points);
      }
    });
    return () => {
      active = false;
    };
  }, [range, userId]);

  const closeSheet = useCallback(
    (open: boolean) => {
      if (!open) {
        setSheet(null);
      }
    },
    [],
  );

  if (status === 'pending' && wallet === null) {
    return (
      <div className="mx-auto flex w-full max-w-[var(--layout-max)] flex-col gap-4 px-4 py-10 md:px-6">
        <SkeletonPulse className="h-40 rounded-[var(--r-panel)]" label="Loading your wallet" />
        <SkeletonPulse className="h-64 rounded-[var(--r-card)]" />
      </div>
    );
  }

  if (wallet === null) {
    return (
      <div className="mx-auto w-full max-w-[var(--layout-max)] px-4 py-10 md:px-6">
        <EmptyState
          title="Wallet unavailable"
          description="We could not load a wallet for this account. Sign out and back in to try again."
          icon={<WalletIcon aria-hidden="true" className="size-6" />}
        />
      </div>
    );
  }

  const pendingGgpCents = upcomingDividends.reduce((sum, payout) => sum + payout.amountGgpCents, 0);

  return (
    <div className="mx-auto flex w-full max-w-[var(--layout-max)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-[var(--color-text-secondary)]">Wallet</p>
        <h1 className="text-3xl">Good to see you, {user?.firstName ?? 'member'}.</h1>
      </header>

      {lastAction !== null ? <Alert tone="success">{lastAction}</Alert> : null}
      {error !== null ? (
        <Alert tone="error">
          {error}
          <button type="button" onClick={clearError} className="mt-1 w-fit text-xs underline">
            Dismiss
          </button>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="flex flex-col gap-6">
          <EnterTransition>
          <BalanceCard
            balanceGgpCents={wallet.balanceGgpCents}
            fiatLabel={fiatLabel === '' ? '—' : fiatLabel}
            pendingGgpCents={pendingGgpCents}
            totalEarnedGgpCents={wallet.totalEarnedGgpCents}
            visible={balanceVisible}
            onToggleVisibility={toggleBalance}
          />
          </EnterTransition>

          <section aria-label="Wallet actions" className="grid grid-cols-4 gap-2">
            {ACTIONS.map((action) => (
              <PressableScale
                key={action.key}
                onClick={() => {
                  setSheet(action.key);
                }}
                className="flex flex-col items-center justify-center gap-2 rounded-[var(--r-control)] border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2 py-4 text-xs font-medium shadow-[var(--shadow-card)] hover:bg-[var(--color-surface-sunken)]"
              >
                <action.icon aria-hidden="true" className="size-5 text-[var(--color-accent)]" />
                {action.label}
              </PressableScale>
            ))}
          </section>

          <TransactionList
            transactions={visibleTransactions}
            filter={filter}
            onFilterChange={setFilter}
            page={page}
            pageCount={pageCount}
            onPageChange={setPage}
            onResetFilter={() => {
              setFilter('all');
            }}
          />

          <PortfolioChart points={series} rangeDays={range} onRangeChange={setRange} />
        </div>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="cards-heading" className="flex flex-col gap-3">
            <h2 id="cards-heading" className="text-lg font-semibold">
              Your cards
            </h2>
            {cards.length === 0 ? (
              <EmptyState
                title="No cards issued"
                description="Cards appear here once GGP issues one for your account."
              />
            ) : (
              <>
                {activeCard !== null ? (
                  <EnterTransition key={activeCard.id} lift={0} fromScale={scale.cardFrom}>
                    <FocusLift>
                      <CardDisplay card={activeCard} />
                    </FocusLift>
                  </EnterTransition>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {cards.map((card) => (
                    <Button
                      key={card.id}
                      variant={card.id === activeCard?.id ? 'primary' : 'secondary'}
                      size="sm"
                      aria-pressed={card.id === activeCard?.id}
                      onClick={() => {
                        selectCard(card.id);
                      }}
                    >
                      {card.type === 'debit' ? 'Debit' : 'Credit'} ··{card.last4}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-[var(--color-text-tertiary)]">
                  Showing {cards.length} {cards.length === 1 ? 'card' : 'cards'}. Select a card to preview it.
                </p>
              </>
            )}
          </section>

          <DividendSources sources={dividendSources} />
        </div>
      </div>

      <SendSheet open={sheet === 'send'} onOpenChange={closeSheet} />
      <TopUpSheet open={sheet === 'topup'} onOpenChange={closeSheet} />
      <ConvertSheet open={sheet === 'convert'} onOpenChange={closeSheet} />

      <SheetSpring
        open={sheet === 'receive'}
        onOpenChange={closeSheet}
        title="Receive GGP"
        description="Share your member handle to receive an instant transfer."
      >
        <div className="flex flex-col gap-3">
          <p className="rounded-[var(--r-control)] bg-[var(--color-surface-sunken)] px-4 py-3 font-numeric text-lg text-[var(--color-text-primary)]">
            {user?.email ?? '—'}
          </p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Transfers between GGP members settle immediately and appear in your activity list with the sender’s
            name.
          </p>
          <p className="text-xs text-[var(--color-text-tertiary)]">
            Account reference: {wallet.id} · {cards.length} card{cards.length === 1 ? '' : 's'} linked
          </p>
        </div>
      </SheetSpring>

      <p className="sr-only" aria-live="polite">
        {filteredTransactions.length} transactions match the current filter.
      </p>
    </div>
  );
};
