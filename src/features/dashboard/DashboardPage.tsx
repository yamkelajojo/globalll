import { ArrowsLeftRight, ArrowUpRight, Clock, Plus, SealCheck, ShieldWarning } from '@/components/ui/icons';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuthStore } from '@/app/stores/authStore';
import { useWalletStore } from '@/app/stores/walletStore';
import { companyService, type PortfolioEntry } from '@/features/portfolio/services/companyService';
import { StatusPill } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { exchangeRateService } from '@/features/content/services/exchangeRateService';
import { formatDayMonth } from '@/lib/utils/dates';
import { formatFiat, formatGGP } from '@/lib/utils/money';
import { SharedBalanceCard } from '@/motion/SharedBalanceCard';
import { StaggeredList } from '@/motion/StaggeredList';

const RECENT_LIMIT = 5;

const TYPE_LABELS = {
  dividend: 'Dividend',
  transfer_in: 'Transfer in',
  transfer_out: 'Transfer out',
  conversion_in: 'Conversion in',
  conversion_out: 'Conversion out',
  topup: 'Top-up',
  withdrawal: 'Withdrawal',
} as const;

const QUICK_ACTIONS = [
  { to: '/wallet', label: 'Send GGP', icon: ArrowUpRight },
  { to: '/wallet', label: 'Top up', icon: Plus },
  { to: '/wallet', label: 'Convert', icon: ArrowsLeftRight },
] as const;

export const DashboardPage = () => {
  const user = useAuthStore((state) => state.user);
  const userId = user?.id ?? null;
  const load = useWalletStore((state) => state.load);
  const wallet = useWalletStore((state) => state.wallet);
  const transactions = useWalletStore((state) => state.transactions);
  const holdings = useWalletStore((state) => state.holdings);
  const upcomingDividends = useWalletStore((state) => state.upcomingDividends);
  const status = useWalletStore((state) => state.status);
  const [fiatLabel, setFiatLabel] = useState('');
  const [portfolio, setPortfolio] = useState<PortfolioEntry[]>([]);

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
    void companyService.getCompaniesForUser(userId).then((entries) => {
      if (active) {
        setPortfolio(entries);
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const portfolioValue = holdings.reduce((sum, holding) => sum + holding.currentValueGgpCents, 0);
  const companyName = (companyId: string): string =>
    portfolio.find((entry) => entry.company.id === companyId)?.company.name ??
    companyId.replace('cmp_', '').replace(/-/g, ' ');
  const recent = transactions.slice(0, RECENT_LIMIT);
  const kycVerified = user?.kycStatus === 'verified';

  return (
    <div className="mx-auto flex w-full max-w-[var(--layout-max)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <header className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-[var(--color-text-secondary)]">Dashboard</p>
          <h1 className="text-3xl">Welcome back, {user?.firstName ?? 'member'}.</h1>
        </div>
        {kycVerified ? (
          <StatusPill tone="success">
            <SealCheck aria-hidden="true" className="size-3" weight="fill" />
            Identity verified
          </StatusPill>
        ) : (
          <StatusPill tone="warning">
            <ShieldWarning aria-hidden="true" className="size-3" weight="fill" />
            Verification pending
          </StatusPill>
        )}
      </header>

      <section
        aria-label="Wallet summary"
        className="surface-panel grid gap-6 p-6 md:grid-cols-3 md:p-8"
      >
        <div>
          <h2 className="text-sm tracking-[0.12em] text-[var(--color-text-tertiary)] uppercase">Available</h2>
          <SharedBalanceCard
            amountLabel={wallet === null ? '—' : formatGGP(wallet.balanceGgpCents)}
            label="Available balance"
            className="mt-1 block text-3xl font-semibold"
          />
          <p className="font-numeric text-sm text-[var(--color-text-secondary)]">
            {fiatLabel === '' ? '—' : `≈ ${fiatLabel}`}
          </p>
        </div>
        <div>
          <h2 className="text-sm tracking-[0.12em] text-[var(--color-text-tertiary)] uppercase">Portfolio</h2>
          <p className="font-numeric mt-1 text-3xl font-semibold">
            {status === 'pending' && wallet === null ? '—' : formatGGP(portfolioValue)}
          </p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {holdings.length} {holdings.length === 1 ? 'company' : 'companies'} part-funded
          </p>
        </div>
        <div>
          <h2 className="text-sm tracking-[0.12em] text-[var(--color-text-tertiary)] uppercase">Upcoming</h2>
          <p className="font-numeric mt-1 text-3xl font-semibold">
            {formatGGP(upcomingDividends.reduce((sum, payout) => sum + payout.amountGgpCents, 0))}
          </p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {upcomingDividends.length} pending {upcomingDividends.length === 1 ? 'payout' : 'payouts'}
          </p>
        </div>
      </section>

      <section aria-label="Quick actions" className="flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((action) => (
          <Button key={action.label} asChild variant="secondary" size="md">
            <Link to={action.to}>
              <action.icon aria-hidden="true" className="size-4" />
              {action.label}
            </Link>
          </Button>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="Recent activity" className="surface-card flex flex-col">
          <div className="flex items-center justify-between border-b border-[var(--color-hairline)] p-5">
            <h2 className="text-lg font-semibold">Recent activity</h2>
            <Link to="/wallet" className="text-sm font-medium">
              View all activity
            </Link>
          </div>
          <StaggeredList
            ariaLabel="Recent activity"
            items={recent}
            className="divide-y divide-[var(--color-hairline)]"
            itemClassName="flex items-center justify-between gap-3 px-5 py-3.5"
            keyOf={(transaction) => transaction.id}
            renderItem={(transaction) => (
              <>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm text-[var(--color-text-primary)]">{transaction.description}</span>
                  <span className="text-xs text-[var(--color-text-tertiary)]">
                    {formatDayMonth(transaction.createdAt)} · {TYPE_LABELS[transaction.type]}
                  </span>
                </span>
                <span
                  className={`font-numeric text-sm font-medium whitespace-nowrap ${
                    transaction.amountGgpCents >= 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-text-primary)]'
                  }`}
                >
                  {transaction.amountGgpCents >= 0 ? '+' : '−'}
                  {formatGGP(Math.abs(transaction.amountGgpCents))}
                </span>
              </>
            )}
          />
          {recent.length === 0 && status === 'ready' ? (
            <p className="px-5 py-6 text-sm text-[var(--color-text-secondary)]">No activity yet.</p>
          ) : null}
        </section>

        <section aria-label="Upcoming dividends" className="surface-card flex flex-col">
          <div className="border-b border-[var(--color-hairline)] p-5">
            <h2 className="text-lg font-semibold">Upcoming dividends</h2>
          </div>
          <ul className="divide-y divide-[var(--color-hairline)]">
            {upcomingDividends.map((payout) => {
              const holding = holdings.find((candidate) => candidate.id === payout.holdingId);
              return (
                <li key={payout.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <span className="flex flex-col">
                    <span className="text-sm font-medium text-[var(--color-text-primary)]">
                      {companyName(payout.companyId)} payout
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-tertiary)]">
                      <Clock aria-hidden="true" className="size-3" />
                      Paid after {formatDayMonth(payout.periodEnd)}
                      {holding !== undefined ? ` · ${holding.units} units` : ''}
                    </span>
                  </span>
                  <span className="font-numeric text-sm font-medium">{formatGGP(payout.amountGgpCents)}</span>
                </li>
              );
            })}
            {upcomingDividends.length === 0 ? (
              <li className="px-5 py-6 text-sm text-[var(--color-text-secondary)]">
                Nothing scheduled. Dividends appear here before they are paid.
              </li>
            ) : null}
          </ul>
        </section>
      </div>
    </div>
  );
};
