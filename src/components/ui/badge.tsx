import { CheckCircle, Circle, CircleDashed, Warning } from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type StatusTone = 'success' | 'warning' | 'error' | 'neutral';

const toneStyles: Readonly<Record<StatusTone, string>> = {
  success: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
  warning: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  error: 'bg-[var(--color-error-soft)] text-[var(--color-error)]',
  neutral: 'bg-[var(--color-neutral-chip)] text-[var(--color-text-secondary)]',
};

const toneIcons: Readonly<Record<StatusTone, Icon>> = {
  success: CheckCircle,
  warning: CircleDashed,
  error: Warning,
  neutral: Circle,
};

export interface StatusPillProps {
  tone: StatusTone;
  children: ReactNode;
  className?: string;
}

export const StatusPill = ({ tone, children, className }: StatusPillProps) => {
  const Icon = toneIcons[tone];
  return (
    <span
      data-tone={tone}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--r-pill)] px-2.5 py-1 text-xs font-medium',
        toneStyles[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3" weight="fill" />
      {children}
    </span>
  );
};

export interface BadgeProps {
  children: ReactNode;
  className?: string;
}

export const Badge = ({ children, className }: BadgeProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-[var(--r-pill)] bg-[var(--color-surface-sunken)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)]',
      className,
    )}
  >
    {children}
  </span>
);
