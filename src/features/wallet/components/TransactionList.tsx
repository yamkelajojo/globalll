import { ArrowDownLeft, ArrowUpRight, ArrowsClockwise, CaretLeft, CaretRight, Coins, ArrowsLeftRight } from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { Transaction, TransactionType } from '@/db/schema';
import { Badge, StatusPill } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { formatDayMonth } from '@/lib/utils/dates';
import { formatGGP } from '@/lib/utils/money';
import type { TransactionFilter } from '@/app/stores/walletStore';

const TYPE_LABELS: Readonly<Record<TransactionType, string>> = {
  dividend: 'Dividend',
  transfer_in: 'Transfer in',
  transfer_out: 'Transfer out',
  conversion_in: 'Conversion in',
  conversion_out: 'Conversion out',
  topup: 'Top-up',
  withdrawal: 'Withdrawal',
};

const TYPE_ICONS: Readonly<Record<TransactionType, Icon>> = {
  dividend: Coins,
  transfer_in: ArrowDownLeft,
  transfer_out: ArrowUpRight,
  conversion_in: ArrowsLeftRight,
  conversion_out: ArrowsClockwise,
  topup: ArrowDownLeft,
  withdrawal: ArrowUpRight,
};

const FILTER_OPTIONS: readonly { value: TransactionFilter; label: string }[] = [
  { value: 'all', label: 'All activity' },
  { value: 'dividend', label: 'Dividends' },
  { value: 'transfer_in', label: 'Transfers in' },
  { value: 'transfer_out', label: 'Transfers out' },
  { value: 'conversion_in', label: 'Conversions in' },
  { value: 'conversion_out', label: 'Conversions out' },
  { value: 'topup', label: 'Top-ups' },
  { value: 'withdrawal', label: 'Withdrawals' },
];

const formatSignedAmount = (cents: number): string => {
  const formatted = formatGGP(Math.abs(cents));
  return cents >= 0 ? `+${formatted}` : `−${formatted}`;
};

export interface TransactionListProps {
  transactions: Transaction[];
  filter: TransactionFilter;
  onFilterChange: (filter: TransactionFilter) => void;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  onResetFilter?: () => void;
}

export const TransactionList = ({
  transactions,
  filter,
  onFilterChange,
  page,
  pageCount,
  onPageChange,
  onResetFilter,
}: TransactionListProps) => (
  <section aria-labelledby="activity-heading" className="surface-card flex flex-col">
    <div className="flex flex-col gap-3 border-b border-[var(--color-hairline)] p-5 sm:flex-row sm:items-center sm:justify-between">
      <h2 id="activity-heading" className="text-lg font-semibold">
        Activity
      </h2>
      <div className="flex items-center gap-2">
        <label htmlFor="transaction-filter" className="text-xs text-[var(--color-text-secondary)]">
          Filter transactions
        </label>
        <select
          id="transaction-filter"
          value={filter}
          onChange={(event) => {
            onFilterChange(event.target.value as TransactionFilter);
          }}
          className="h-9 rounded-[var(--r-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm"
        >
          {FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>

    {transactions.length === 0 ? (
      <div className="p-5">
        <EmptyState
          title="No transactions yet"
          description="When you receive dividends or move money, every entry appears here with its running balance."
          action={
            onResetFilter !== undefined ? (
              <Button variant="secondary" size="sm" onClick={onResetFilter}>
                Show all activity
              </Button>
            ) : undefined
          }
          icon={<Coins aria-hidden="true" className="size-6" />}
        />
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Wallet activity, newest first</caption>
          <thead>
            <tr className="text-xs tracking-[0.08em] text-[var(--color-text-tertiary)] uppercase">
              <th scope="col" className="px-5 py-3 font-medium">
                Date
              </th>
              <th scope="col" className="px-2 py-3 font-medium">
                Type
              </th>
              <th scope="col" className="px-2 py-3 font-medium">
                Details
              </th>
              <th scope="col" className="hidden px-2 py-3 text-right font-medium sm:table-cell">
                Balance
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => {
              const Icon = TYPE_ICONS[transaction.type];
              return (
                <tr key={transaction.id} className="border-t border-[var(--color-hairline)]">
                  <td className="px-5 py-3.5 whitespace-nowrap text-[var(--color-text-secondary)]">
                    {formatDayMonth(transaction.createdAt)}
                  </td>
                  <td className="px-2 py-3.5">
                    <span className="flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                      <Icon aria-hidden="true" className="size-3.5" />
                      {TYPE_LABELS[transaction.type]}
                    </span>
                  </td>
                  <td className="max-w-[14rem] px-2 py-3.5">
                    <span className="flex flex-col gap-1">
                      <span className="truncate text-[var(--color-text-primary)]">{transaction.description}</span>
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-xs text-[var(--color-text-tertiary)]">
                          {transaction.counterpartyName ?? 'GGP'}
                        </span>
                        {transaction.status === 'pending' ? (
                          <StatusPill tone="warning">Pending</StatusPill>
                        ) : transaction.status === 'failed' ? (
                          <StatusPill tone="error">Failed</StatusPill>
                        ) : null}
                      </span>
                    </span>
                  </td>
                  <td className="font-numeric hidden px-2 py-3.5 text-right text-[var(--color-text-secondary)] sm:table-cell">
                    {formatGGP(transaction.balanceAfterGgpCents)}
                  </td>
                  <td
                    className={`font-numeric px-5 py-3.5 text-right font-medium whitespace-nowrap ${
                      transaction.amountGgpCents >= 0
                        ? 'text-[var(--color-success)]'
                        : 'text-[var(--color-text-primary)]'
                    }`}
                  >
                    {formatSignedAmount(transaction.amountGgpCents)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}

    {pageCount > 1 ? (
      <nav
        aria-label="Activity pagination"
        className="flex items-center justify-between gap-3 border-t border-[var(--color-hairline)] p-4"
      >
        <Button variant="secondary" size="sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
          <CaretLeft aria-hidden="true" className="size-4" weight="bold" />
          Previous page
        </Button>
        <p aria-live="polite" className="font-numeric text-xs text-[var(--color-text-secondary)]">
          Page {page} of {pageCount}
        </p>
        <Button variant="secondary" size="sm" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount}>
          Next page
          <CaretRight aria-hidden="true" className="size-4" weight="bold" />
        </Button>
      </nav>
    ) : null}
  </section>
);

export const TransactionMeta = Badge;
