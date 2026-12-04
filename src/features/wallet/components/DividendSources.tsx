import { CaretRight, PiggyBank } from '@/components/ui/icons';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/feedback';
import { SheetSpring } from '@/motion/SheetSpring';
import type { DividendSource } from '@/features/portfolio/services/dividendService';
import { formatFullDate } from '@/lib/utils/dates';
import { formatGGP } from '@/lib/utils/money';

const frequencyLabels = {
  monthly: 'Monthly dividends',
  quarterly: 'Quarterly dividends',
  annually: 'Annual dividend',
} as const;

export interface DividendSourcesProps {
  sources: DividendSource[];
}

export const DividendSources = ({ sources }: DividendSourcesProps) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = sources.find((source) => source.company.id === activeId) ?? null;

  return (
    <section aria-labelledby="sources-heading" className="surface-card flex flex-col">
      <div className="border-b border-[var(--color-hairline)] p-5">
        <h2 id="sources-heading" className="text-lg font-semibold">
          Dividend sources
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Companies your units part-fund, and what they have returned so far.
        </p>
      </div>

      {sources.length === 0 ? (
        <div className="p-5">
          <EmptyState
            title="No dividend sources yet"
            description="Once GGP deploys capital into a company you hold, its payouts appear here."
            icon={<PiggyBank aria-hidden="true" className="size-6" />}
          />
        </div>
      ) : (
        <ul className="divide-y divide-[var(--color-hairline)]">
          {sources.map((source) => (
            <li key={source.company.id}>
              <button
                type="button"
                onClick={() => {
                  setActiveId(source.company.id);
                }}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[var(--color-surface-sunken)]"
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="truncate font-medium text-[var(--color-text-primary)]">
                    {source.company.name}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge>{frequencyLabels[source.company.dividendFrequency]}</Badge>
                    <span className="text-xs text-[var(--color-text-tertiary)]">
                      {source.payoutCount} {source.payoutCount === 1 ? 'payout' : 'payouts'}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-numeric text-sm font-medium whitespace-nowrap">
                    {formatGGP(source.totalGgpCents)}
                  </span>
                  <CaretRight aria-hidden="true" className="size-4 text-[var(--color-text-tertiary)]" weight="bold" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <SheetSpring
        open={active !== null}
        onOpenChange={(open) => {
          if (!open) {
            setActiveId(null);
          }
        }}
        title={active?.company.name ?? 'Dividend source'}
        description={active?.company.description}
      >
        {active !== null ? (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-[var(--color-text-secondary)]">Lifetime dividends</dt>
              <dd className="font-numeric text-lg font-semibold">{formatGGP(active.totalGgpCents)}</dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">Payouts</dt>
              <dd className="font-numeric text-lg font-semibold">{active.payoutCount}</dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">Yield</dt>
              <dd className="font-numeric text-lg font-semibold">{active.company.dividendYieldPercent}%</dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">Last paid</dt>
              <dd className="text-base font-medium">
                {active.lastPaidAt === null ? '—' : formatFullDate(active.lastPaidAt)}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[var(--color-text-secondary)]">Sector</dt>
              <dd className="text-base font-medium capitalize">{active.company.sector.replace('-', ' ')}</dd>
            </div>
          </dl>
        ) : null}
      </SheetSpring>
    </section>
  );
};
