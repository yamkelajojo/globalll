import { useEffect, useRef } from 'react';
import { motion } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

export interface SharedBalanceCardProps {
  /** The already-formatted figure, e.g. `formatGGP(wallet.balanceGgpCents)`. */
  amountLabel: string;
  className?: string;
  /** Rendered as the element's accessible label when the figure alone is ambiguous. */
  label?: string;
}

/**
 * The member's balance, as one continuous element across screens.
 *
 * Two mechanisms keep it feeling like the same object rather than a redraw:
 * a stable `view-transition-name` so navigation morphs the figure, and a short
 * settle animation whenever the amount changes in place.
 *
 * The change flag is written straight to the DOM rather than through state: a
 * new amount must not cost the screen a re-render just to replay 400ms of
 * transform.
 */
export const SharedBalanceCard = ({ amountLabel, className, label }: SharedBalanceCardProps) => {
  const reduced = useReducedMotion();
  const previous = useRef(amountLabel);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const figureRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const element = figureRef.current;
    if (previous.current === amountLabel) {
      return;
    }
    previous.current = amountLabel;
    if (element === null || reduced) {
      return;
    }
    element.setAttribute('data-balance-changed', 'true');
    if (timer.current !== null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      element.setAttribute('data-balance-changed', 'false');
    }, motion.emphasis.durationMs);
  }, [amountLabel, reduced]);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  return (
    <span
      ref={figureRef}
      data-testid="shared-balance"
      data-continuity="balance"
      data-balance-changed="false"
      data-motion={reduced ? 'reduced' : 'motion'}
      aria-label={label}
      aria-live="polite"
      className={cn('motion-balance font-numeric', className)}
      style={{
        viewTransitionName: 'ggp-balance',
        ['--balance-duration' as string]: `${motion.emphasis.durationMs}ms`,
        ['--balance-easing' as string]: motion.emphasis.easing,
      }}
    >
      {amountLabel}
    </span>
  );
};
