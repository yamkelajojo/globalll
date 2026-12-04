import { CheckCircle, Info, Warning } from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type AlertTone = 'info' | 'success' | 'error';

export interface AlertProps {
  tone: AlertTone;
  children: ReactNode;
  className?: string;
}

const alertStyles: Readonly<Record<AlertTone, string>> = {
  info: 'bg-[var(--color-surface-sunken)] text-[var(--color-text-secondary)]',
  success: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
  error: 'bg-[var(--color-error-soft)] text-[var(--color-error)]',
};

const alertIcons: Readonly<Record<AlertTone, Icon>> = {
  info: Info,
  success: CheckCircle,
  error: Warning,
};

export const Alert = ({ tone, children, className }: AlertProps) => {
  const Icon = alertIcons[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={cn(
        'flex items-start gap-2.5 rounded-[var(--r-control)] px-4 py-3 text-sm',
        alertStyles[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" weight="fill" />
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
};

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export const EmptyState = ({ title, description, action, icon }: EmptyStateProps) => (
  <div className="flex flex-col items-center gap-3 rounded-[var(--r-card)] border border-dashed border-[var(--color-border)] px-6 py-12 text-center">
    {icon !== undefined ? <div className="text-[var(--color-text-tertiary)]">{icon}</div> : null}
    <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{title}</h3>
    <p className="max-w-sm text-sm text-[var(--color-text-secondary)]">{description}</p>
    {action}
  </div>
);
