import { Eye, EyeSlash, TrendUp } from '@/components/ui/icons';
import type { GgpCents } from '@/db/schema';
import { formatGGP } from '@/lib/utils/money';
import { SharedBalanceCard } from '@/motion/SharedBalanceCard';

export interface BalanceCardProps {
  balanceGgpCents: GgpCents;
  fiatLabel: string;
  pendingGgpCents?: GgpCents;
  totalEarnedGgpCents?: GgpCents;
  visible?: boolean;
  onToggleVisibility?: () => void;
}

const MASK = '•••••• GGP';

export const BalanceCard = ({
  balanceGgpCents,
  fiatLabel,
  pendingGgpCents = 0,
  totalEarnedGgpCents,
  visible = true,
  onToggleVisibility,
}: BalanceCardProps) => (
  <section aria-labelledby="balance-heading" className="surface-panel flex flex-col gap-4 p-6 md:p-8">
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="balance-heading" className="text-sm font-medium tracking-[0.12em] text-[var(--color-text-tertiary)] uppercase">
          Available balance
        </h2>
        <SharedBalanceCard
          amountLabel={visible ? formatGGP(balanceGgpCents) : MASK}
          label={"Available balance"}
          className="text-4xl font-semibold text-[var(--color-text-primary)] md:text-5xl"
        />
        <p className="font-numeric text-sm text-[var(--color-text-secondary)]">
          {visible ? `≈ ${fiatLabel}` : '≈ ••••'}
        </p>
      </div>
      {onToggleVisibility !== undefined ? (
        <button
          type="button"
          onClick={onToggleVisibility}
          aria-pressed={visible}
          aria-label={visible ? 'Hide balance' : 'Show balance'}
          className="flex size-10 shrink-0 items-center justify-center rounded-[var(--r-pill)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)]"
        >
          {visible ? (
            <Eye aria-hidden="true" className="size-4" />
          ) : (
            <EyeSlash aria-hidden="true" className="size-4" />
          )}
        </button>
      ) : null}
    </div>

    <div className="flex flex-wrap gap-x-8 gap-y-3">
      {pendingGgpCents > 0 ? (
        <div>
          <p className="text-xs tracking-[0.1em] text-[var(--color-text-tertiary)] uppercase">Pending dividends</p>
          <p className="font-numeric text-base font-medium">{visible ? formatGGP(pendingGgpCents) : '•••• GGP'}</p>
        </div>
      ) : null}
      {totalEarnedGgpCents !== undefined ? (
        <div>
          <p className="flex items-center gap-1 text-xs tracking-[0.1em] text-[var(--color-text-tertiary)] uppercase">
            <TrendUp aria-hidden="true" className="size-3" weight="bold" />
            Total earned
          </p>
          <p className="font-numeric text-base font-medium">
            {visible ? formatGGP(totalEarnedGgpCents) : '•••• GGP'}
          </p>
        </div>
      ) : null}
    </div>
  </section>
);
