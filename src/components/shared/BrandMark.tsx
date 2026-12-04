import { Link } from 'react-router';
import { cn } from '@/lib/utils/cn';

export interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export const BrandMark = ({ compact = false, className }: BrandMarkProps) => (
  <Link
    to="/"
    className={cn('inline-flex items-center gap-2.5 rounded-[var(--r-pill)]', className)}
    aria-label="Global Group Of The People — home"
  >
    <span
      aria-hidden="true"
      className="relative grid size-8 shrink-0 place-items-center rounded-[10px_2px_10px_10px] bg-[var(--color-text-primary)] text-[var(--color-text-inverse)]"
    >
      <span className="font-display text-[9px] font-bold tracking-[0.06em]">GGP</span>
    </span>
    {compact ? null : (
      <span className="flex flex-col leading-tight">
        <span className="font-display text-sm font-semibold tracking-[-0.01em] text-[var(--color-text-primary)]">
          Global Group Of The People
        </span>
        <span className="text-[10px] tracking-[0.14em] text-[var(--color-text-tertiary)] uppercase">
          Heritage · Finance
        </span>
      </span>
    )}
  </Link>
);
