import * as Dialog from '@radix-ui/react-dialog';
import { X } from '@/components/ui/icons';
import type { ReactNode } from 'react';
import { motion } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

export interface SheetSpringProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  onAfterClose?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
} as const;

export const SheetSpring = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  onAfterClose,
  size = 'md',
}: SheetSpringProps) => {
  const reduced = useReducedMotion();

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          data-motion={reduced ? 'reduced' : 'motion'}
          className="motion-sheet-overlay fixed inset-0 z-40 bg-[rgb(0_0_0_/_0.32)] backdrop-blur-[2px]"
          style={{
            ['--sheet-opacity-duration' as string]: `${motion.state.durationMs}ms`,
            ['--sheet-opacity-easing' as string]: motion.state.easing,
          }}
        />
        <Dialog.Content
          data-motion={reduced ? 'reduced' : 'motion'}
          className={cn(
            'motion-sheet-panel fixed inset-x-0 bottom-0 z-50 w-full rounded-t-[var(--r-sheet)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-overlay)] focus:outline-none',
            'sm:inset-x-auto sm:top-1/2 sm:left-1/2 sm:bottom-auto sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[var(--r-panel)]',
            'max-h-[90dvh] overflow-y-auto',
            sizeClasses[size],
          )}
          style={{
            ['--sheet-duration' as string]: `${motion.sheet.durationMs}ms`,
            ['--sheet-easing' as string]: motion.sheet.easing,
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onAfterClose?.();
          }}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="font-display text-xl font-semibold text-[var(--color-text-primary)]">
                {title}
              </Dialog.Title>
              {description !== undefined ? (
                <Dialog.Description className="text-sm text-[var(--color-text-secondary)]">
                  {description}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="flex size-9 shrink-0 items-center justify-center rounded-[var(--r-pill)] text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-chip)]"
              >
                <X aria-hidden="true" className="size-4" weight="bold" />
              </button>
            </Dialog.Close>
          </div>
          <div className="flex flex-col gap-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
