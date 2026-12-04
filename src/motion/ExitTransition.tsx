import { useEffect, useState, type ReactNode } from 'react';
import { motion } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

export interface ExitTransitionProps {
  /** Set to false to start the leave transition; the content unmounts when it ends. */
  open: boolean;
  children: ReactNode;
  /** Override for tests and for surfaces that need a different beat. */
  forceReducedMotion?: boolean;
  durationMs?: number;
  className?: string;
  /** Called once the leave transition has finished and content is gone. */
  onExited?: () => void;
}

/**
 * Keeps content mounted for the length of its leave transition, then removes it.
 * Unmounts synchronously under reduced motion: nothing should delay the reader's
 * departure from a screen.
 */
export const ExitTransition = ({
  open,
  children,
  forceReducedMotion,
  durationMs = motion.exit.durationMs,
  className,
  onExited,
}: ExitTransitionProps) => {
  const prefersReduced = useReducedMotion();
  const reduced = forceReducedMotion ?? prefersReduced;
  const [wasOpen, setWasOpen] = useState(open);
  const [gone, setGone] = useState(false);

  // Derive the state transition during render instead of in an effect: closing
  // is a pure consequence of `open` flipping, and doing it here avoids a frame
  // where the leave animation has not started yet.
  if (open !== wasOpen) {
    setWasOpen(open);
    setGone(false);
  }

  useEffect(() => {
    if (open) {
      return;
    }
    if (reduced) {
      // Nothing is animating, so there is nothing to wait for.
      onExited?.();
      return;
    }
    const timer = setTimeout(() => {
      setGone(true);
      onExited?.();
    }, durationMs);
    return () => {
      clearTimeout(timer);
    };
    // `onExited` is intentionally read from the latest closure, not tracked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reduced, durationMs]);

  if (!open && (gone || reduced)) {
    return null;
  }

  const closing = !open;

  return (
    <div
      data-state={closing ? 'closing' : 'open'}
      data-motion={reduced ? 'reduced' : 'motion'}
      className={cn('motion-exit', className)}
      style={{
        ['--exit-duration' as string]: `${durationMs}ms`,
        ['--exit-easing' as string]: motion.exit.easing,
      }}
    >
      {children}
    </div>
  );
};
